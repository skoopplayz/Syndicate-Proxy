// Ottaplay Pool Launcher backend: premade account pool, FIFO queue, 20-minute sessions.
import { getCatalog, resolveGame, OTTA_LOGIN_URL } from "./otta_catalog";
import { pool, poolStatus, reserve, releaseSession, sessionView, touchSession, addAccounts, startPoolTimers, setEndHook, type PoolGame } from "./otta_accounts";
import { launchSession } from "./otta_launch";
import { sendSignal, signalEvents, stopRuntime } from "./otta_stream";

let registered = false;
function adminKey() { return String(process.env.OTTA_POOL_ADMIN_KEY || process.env.ABHI_SECRET || ""); }
function adminOk(req: any) { const k = adminKey(); return !!k && String(req.headers["x-admin-key"] || "") === k; }

export function registerOttaPool(app: any) {
  if (registered) return; registered = true;
  setEndHook((s) => stopRuntime(s.id));
  startPoolTimers();

  app.get("/cloud.html", async (_req: any, reply: any) => {
    try {
      const html = await Bun.file(new URL("../cloud.html", import.meta.url)).text();
      return reply.type("text/html; charset=utf-8").header("cache-control", "no-cache").send(html);
    } catch { return reply.code(404).type("text/plain").send("cloud.html was not found."); }
  });
  app.get("/cloud", async (_req: any, reply: any) => reply.redirect("/cloud.html", 302));

  app.get("/api/otta/pool", async (_req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    return { ...poolStatus(), login_url: OTTA_LOGIN_URL };
  });

  app.get("/api/otta/games", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    try {
      const games = await getCatalog(req.query?.refresh === "1");
      const q = String(req.query?.q || "").trim().toLowerCase();
      const list = (q ? games.filter((g) => g.name.toLowerCase().includes(q) || g.key.toLowerCase().includes(q) || g.labels.join(" ").toLowerCase().includes(q)) : games)
        .map((g) => ({ id: g.id, key: g.key, name: g.name, img: g.img, labels: g.labels }));
      return { count: list.length, total: games.length, games: list };
    } catch (e: any) { return reply.code(502).send({ error: String(e?.message || e) }); }
  });

  app.post("/api/otta/pool/accounts", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    if (!adminKey()) return reply.code(503).send({ error: "Set OTTA_POOL_ADMIN_KEY or ABHI_SECRET to manage pooled accounts." });
    if (!adminOk(req)) return reply.code(401).send({ error: "Invalid admin key." });
    const body = req.body || {};
    const list = Array.isArray(body) ? body : body.accounts;
    if (!Array.isArray(list) || !list.length) return reply.code(400).send({ error: "Send { accounts: [{ email, password }] } or [{ token, sn }]." });
    const res = addAccounts(list);
    return { ok: true, ...res, pool: poolStatus() };
  });

  app.post("/api/otta/sessions", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    const body = req.body || {};
    if (!body.game_id && !body.game_key) return reply.code(400).send({ error: "Pick a game first." });
    let game: PoolGame;
    try { game = await resolveGame(body); } catch (e: any) { return reply.code(400).send({ error: String(e?.message || e) }); }
    const res = reserve(game);
    if (!res.ok) { if (res.retry_after) reply.header("retry-after", String(res.retry_after)); return reply.code(res.code).send({ error: res.error, retry_after: res.retry_after }); }
    return reply.code(res.view.status === "reserved" ? 200 : 202).send({ ...res.view, pool: { ready: poolStatus().ready, queued: poolStatus().queued } });
  });

  app.get("/api/otta/sessions/:id", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    const v = sessionView(String(req.params.id));
    if (!v) return reply.code(404).send({ error: "Session not found or expired." });
    return v;
  });

  app.post("/api/otta/sessions/:id/launch", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    const sess = pool.sessions.get(String(req.params.id));
    if (!sess) return reply.code(404).send({ error: "Session not found or expired." });
    if (sess.status === "queued") return reply.code(409).send({ error: "Still waiting in the account queue.", position: sess.queuePos || 1 });
    if (sess.status === "active" && sess.runtime) return reply.code(409).send({ error: "This session is already running." });
    if (sess.status === "ended") return reply.code(410).send({ error: "Session ended." });
    if (sess.status === "launching") return reply.code(409).send({ error: "Launch is already in progress." });
    sess.status = "launching";
    const res = await launchSession(sess, sess.id);
    if (!res.ok) {
      if ((res as any).invalidate && sess.account) sess.account.invalid = true;
      releaseSession(sess.id, "launch_failed");
      const retry = reply.code(res.code || 502).send({ error: res.error });
      return retry;
    }
    return res;
  });

  app.get("/api/otta/sessions/:id/signal", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    const since = Number(req.query?.since || 0) || 0;
    const r = signalEvents(String(req.params.id), since);
    if (!r.ok) return reply.code(r.code || 404).send({ error: r.error });
    return r;
  });

  app.post("/api/otta/sessions/:id/signal", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    const sess = pool.sessions.get(String(req.params.id));
    if (!sess || sess.status === "ended") return reply.code(404).send({ error: "Session not found or expired." });
    const r = sendSignal(String(req.params.id), req.body || {});
    if (!r.ok) return reply.code(409).send({ error: r.error });
    return { ok: true };
  });

  app.post("/api/otta/sessions/:id/ping", async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    const r = touchSession(String(req.params.id));
    if (r.error) return reply.code(r.code || 404).send({ error: r.error });
    return r;
  });

  const quit = async (req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    releaseSession(String(req.params.id), "quit_requested");
    return { ok: true };
  };
  app.post("/api/otta/sessions/:id/quit", quit);
  app.delete("/api/otta/sessions/:id", quit);
}
