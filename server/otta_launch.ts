// Starts an Ottaplay game session with a reserved pool account.
import { attachRuntime, releaseSession, type PoolAccount, type PoolSession } from "./otta_accounts";
import { QUALITY, accountPost, decryptPlayData, ensureAuth, sleep } from "./otta_ot";
import { connectUpstream, pushEvent, registerRuntime, stopRuntime, type Runtime } from "./otta_stream";

function playBody(sess: PoolSession, extra: Record<string, string> = {}) {
  return { game_key: sess.game.key, display_grade: "7", model_name: "Chrome/131.0.0.0", ...extra };
}
async function setGrade(sess: PoolSession, acc: PoolAccount, rt: Runtime) {
  for (const grade of [7, 6]) {
    try {
      const res = await accountPost(acc, "/jyapi/displayGrade", { sc_id: String(rt.scId), display_grade: String(grade) });
      if (res?.status === 200 && res.data?.level_config != null && res.data.level_config !== "") { rt.levelConfig = res.data.level_config; (sess as any).quality = grade; return; }
    } catch {}
  }
}
function applyServerData(rt: Runtime, data: any) {
  rt.scId = Number(data.sc_id || data.play_id) || 0; rt.bsScId = Number(data.bs_sc_id || rt.scId) || rt.scId;
  rt.glKey = String(data.gl_key || ""); rt.playConfig = String(data.play_config || "");
  rt.turns = Array.isArray(data.turns) ? data.turns : []; rt.messageServer = data.message_server || null;
}
export async function launchSession(sess: PoolSession, id: string): Promise<{ ok: true; [k: string]: any } | { ok: false; code: number; error: string; invalidate?: boolean }> {
  const acc = sess.account; if (!acc) return { ok: false, code: 409, error: "No account is reserved for this session." };
  let rt: Runtime | undefined;
  try {
    await ensureAuth(acc);
    const cost = await accountPost(acc, "/userGame/checkCost", { game_key: sess.game.key });
    if (!cost || cost.status !== 200) {
      const msg = cost?.status === 100 ? "Ottaplay rejected the pooled account login. Check the account token or password." : cost?.status === 3004 ? "This game needs a paid Ottaplay plan." : `Ottaplay checkCost failed (${cost?.status}${cost?.msg ? ": " + cost.msg : ""}).`;
      return { ok: false, code: 502, error: msg, invalidate: cost?.status === 100 };
    }
    let maxSeconds = sess.maxSeconds;
    const remain = Number(cost.data?.remain_times);
    if (Number.isFinite(remain) && remain > 0) maxSeconds = Math.min(maxSeconds, remain);
    rt = { uuid: id, sn: acc.sn, account: acc, outbox: [], seq: 0, ready: false, levelConfig: null };
    let play = await accountPost(acc, "/jyapi/playGame", playBody(sess));
    if (play && play.status !== 200 && play.status !== 201 && /grade|vip|paid|permission/i.test(String(play.msg || ""))) play = await accountPost(acc, "/jyapi/playGame", playBody(sess));
    let serverData: any = null;
    if (play && (play.status === 201 || (play.status === 200 && play.data?.play_queue_id))) {
      const qid = play.data?.play_queue_id; if (!qid) throw new Error("Ottaplay returned no queue id.");
      pushEvent(rt, { type: "queue", position: Number(play.data?.queue_pos) || 0 });
      const deadline = Date.now() + 5 * 60_000;
      for (;;) {
        await sleep(5000);
        if (sess.status === "ended") return { ok: false, code: 410, error: "Session cancelled." };
        const q = await accountPost(acc, "/jyapi/playQueue", { play_queue_id: String(qid) });
        if (!q || (q.status !== 200 && q.status !== 201)) throw new Error("Ottaplay queue check failed.");
        const pos = Number(q.data?.queue_pos) || 0;
        pushEvent(rt, { type: "queue", position: pos });
        if (pos === 0) {
          const claim = await accountPost(acc, "/jyapi/playGame", playBody(sess, { play_queue_id: String(qid) }));
          if (claim?.status === 200 && claim.data?.result) { serverData = decryptPlayData(claim.data.result); break; }
          throw new Error("Could not claim the Ottaplay game slot.");
        }
        if (Date.now() > deadline) throw new Error("Ottaplay queue wait timed out.");
      }
    } else if (play && play.status === 200 && play.data?.result) {
      serverData = decryptPlayData(play.data.result);
    } else {
      const hints: Record<number, string> = { 412: "No free game slot right now. Try again.", 416: "This game is not available on Ottaplay right now.", 418: "Ottaplay could not load save data for this game.", 419: "This pooled account already has a game open. Wait a minute." };
      throw new Error(hints[Number(play?.status)] || `Ottaplay playGame failed (${play?.status}${play?.msg ? ": " + play.msg : ""}).`);
    }
    applyServerData(rt, serverData);
    await setGrade(sess, acc, rt);
    registerRuntime(id, rt);
    attachRuntime(id, rt, maxSeconds);
    const iceServers = [{ urls: "stun:stun.l.google.com:19302" }, ...(rt.turns || []).map((t: any) => ({ urls: t.turn_url, username: t.turn_user, credential: t.turn_password }))];
    rt.costTimer = setInterval(async () => {
      if (!rt || !rt.scId || sess.status === "ended") return;
      try {
        const c = await accountPost(acc, "/userGame/cost", { sc_id: String(rt.scId), game_type: "1" });
        const left = Number(c?.data?.remain_times);
        if ((c && c.status !== 200) || (Number.isFinite(left) && left <= 0)) { pushEvent(rt, { type: "session_end", message: "Your Ottaplay session has ended." }); releaseSession(id, "out_of_time"); }
      } catch {}
    }, 25000);
    connectUpstream(sess, rt, id);
    return { ok: true, session_id: id, ice_servers: iceServers, max_seconds: maxSeconds, quality: 7, quality_label: QUALITY[7], signal_url: `/api/otta/sessions/${id}/signal`, state: "connecting" };
  } catch (e: any) {
    if (rt) stopRuntime(id);
    const msg = String(e?.message || e || "Could not start the Ottaplay session.");
    if (/Could not log in/i.test(msg)) acc.invalid = true;
    return { ok: false, code: 502, error: msg, invalidate: /Could not log in/i.test(msg) };
  }
}
