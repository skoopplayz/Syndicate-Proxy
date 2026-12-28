// Upstream Ottaplay game-server WebSocket and browser signaling bridge.
import { accountPost, decodeToken } from "./otta_ot";
import { releaseSession, type PoolAccount, type PoolSession } from "./otta_accounts";

export type Runtime = {
  uuid: string; sn: string; account: PoolAccount; ws?: WebSocket; outbox: any[]; seq: number;
  ready: boolean; levelConfig: any; pingTimer?: any; costTimer?: any; closing?: boolean;
  scId?: number; bsScId?: number; glKey?: string; playConfig?: string; turns?: any[]; messageServer?: any;
};
const runtimes = new Map<string, Runtime>();
function push(rt: Runtime, msg: any) { rt.outbox.push({ ...msg, seq: ++rt.seq }); if (rt.outbox.length > 120) rt.outbox.splice(0, rt.outbox.length - 120); }
export function registerRuntime(id: string, rt: Runtime) { runtimes.set(id, rt); }
export function runtimeOf(id: string) { return runtimes.get(id); }
export function signalEvents(id: string, since: number) {
  const rt = runtimes.get(id); if (!rt) return { ok: false as const, code: 404, error: "Session not found or expired." };
  return { ok: true as const, events: rt.outbox.filter((e) => e.seq > since), cursor: rt.seq };
}
export function sendSignal(id: string, msg: any) {
  const rt = runtimes.get(id); if (!rt || !rt.ws || rt.ws.readyState !== 1) return { ok: false, error: "The game connection is not ready yet." };
  if (msg.type === "rtc_offer" && msg.sdp) rt.ws.send(JSON.stringify({ id: "rtc_sdp", from: rt.sn, to: rt.glKey, body: { sdp: msg.sdp, type: "offer" } }));
  else if (msg.type === "rtc_candidate" && msg.candidate) rt.ws.send(JSON.stringify({ id: "rtc_sdp", from: rt.sn, to: rt.glKey, body: { type: "candidate", sdp: msg.candidate } }));
  else return { ok: false, error: "Unknown signal message." };
  return { ok: true };
}
export async function stopGame(acc: PoolAccount | undefined, rt: Runtime | undefined) {
  if (!acc || !rt || rt.closing) return; rt.closing = true;
  try { clearInterval(rt.pingTimer); clearInterval(rt.costTimer); } catch {}
  try { rt.ws?.close(); } catch {}
  if (!rt.scId) return;
  try { await accountPost(acc, "/jyapi/stopGame", { sc_id: String(rt.scId), game_type: "1" }); } catch {}
}
export function stopRuntime(id: string) {
  const rt = runtimes.get(id); if (!rt) return;
  runtimes.delete(id);
  stopGame(rt.account, rt).catch(() => {});
}
export function connectUpstream(sess: PoolSession, rt: Runtime, id: string) {
  const ms = rt.messageServer;
  if (!ms || !ms.url) { push(rt, { type: "session_error", message: "Ottaplay did not return a game server for this game." }); releaseSession(id, "missing_server"); return; }
  const ws = new WebSocket(ms.url); rt.ws = ws;
  const send = (o: any) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  ws.onopen = () => {
    send({ id: "register", type: "webUA", uid: rt.sn, token: decodeToken(String(ms.token || "")) });
    rt.pingTimer = setInterval(() => send({ id: "ping", uid: rt.sn, type: "webUA", status: "gaming", sc_id: rt.bsScId }), 30000);
  };
  ws.onmessage = (ev: any) => {
    let data: any; try { data = JSON.parse(String(ev.data)); } catch { return; }
    const body = data.body || {};
    if (data.id === "register_ack") {
      if (data.code === 200) {
        send({ id: "start_game", from: rt.sn, to: rt.glKey, game_args: "", gp_num: 0, play_config: rt.playConfig, simpleHandler: null, body: { force_soft_dec: 0, session_id: rt.bsScId, sn_user_id: rt.sn, game_name: null, joystick_num: 2 } });
        if (rt.levelConfig != null) send({ id: "set_rate_level", from: rt.sn, to: rt.glKey, level_config: rt.levelConfig });
      } else { push(rt, { type: "session_error", message: "Ottaplay refused the stream connection (code " + data.code + ")." }); releaseSession(id, "register_failed"); }
    } else if (data.id === "start_game") {
      const code = body.code ?? data.code;
      if (code === 200) { if (!rt.ready) { rt.ready = true; push(rt, { type: "game_ready" }); } }
      else if (!rt.ready) { push(rt, { type: "session_error", message: "The game server refused to start the game (code " + code + ")." }); releaseSession(id, "start_game_error"); }
    } else if (data.id === "rtc_sdp") {
      if (body.type === "answer") push(rt, { type: "rtc_answer", sdp: body.sdp });
      else if (body.type === "candidate") push(rt, { type: "rtc_candidate", candidate: body.sdp });
    } else if (data.id === "server_err") {
      const code = body.code ?? data.code;
      if (code === 511) { push(rt, { type: "session_end", message: "The game session ended on the game server." }); releaseSession(id, "server_err_511"); }
      else if (!rt.ready) { push(rt, { type: "session_error", message: "The game server reported an error (code " + code + ")." }); releaseSession(id, "server_err"); }
    } else if (data.id === "stop_session") { push(rt, { type: "session_end", message: "The game session ended on the game server." }); releaseSession(id, "stop_session"); }
  };
  ws.onclose = () => {
    clearInterval(rt.pingTimer); if (rt.closing) return;
    if (runtimes.has(id) && !rt.closing) { push(rt, { type: rt.ready ? "session_end" : "session_error", message: "The game stream closed." }); releaseSession(id, "upstream_closed"); }
  };
  ws.onerror = () => {};
}
export { push as pushEvent };
