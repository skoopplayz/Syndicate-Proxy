// Streaming proxy fix for Syndicate Cloud (Kyro / Ottaplay).
// POST routes such as /otta/v1/createSession stream progress lines and never fit
// the JSON buffer path. This hook pipes the request and response as streams.
import http from "node:http";

export function registerCloudFix(app: any) {
  app.addHook("onRequest", async (req: any, reply: any) => {
    const url = String(req.raw.url || "");
    const path = url.split("?")[0];
    if (!path.startsWith("/otta/") && !path.startsWith("/kyro/")) return;
    const method = String(req.method || "GET").toUpperCase();
    if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;
    const port = Number(process.env.KYRO_PORT || 3012);
    reply.hijack();
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      const headers: any = { ...req.headers, host: `127.0.0.1:${port}` };
      delete headers["transfer-encoding"];
      const p = http.request({ host: "127.0.0.1", port, path: url, method, headers }, (res) => {
        try {
          reply.raw.writeHead(res.statusCode || 502, res.headers);
        } catch {}
        res.pipe(reply.raw);
        res.on("end", finish);
        res.on("close", finish);
        res.on("error", finish);
      });
      p.on("error", (e: any) => {
        try {
          if (!reply.raw.headersSent) reply.raw.writeHead(502, { "content-type": "application/json", "cache-control": "no-store" });
          reply.raw.end(JSON.stringify({ error: "Syndicate Cloud request failed: " + (e && e.message ? e.message : e) }));
        } catch {}
        finish();
      });
      req.raw.on("aborted", () => { try { p.destroy(); } catch {} finish(); });
      reply.raw.on("close", () => { if (!reply.raw.writableFinished) { try { p.destroy(); } catch {} } finish(); });
      try { req.raw.pipe(p); } catch (e: any) {
        try { reply.raw.end(JSON.stringify({ error: "Syndicate Cloud request failed: " + (e && e.message ? e.message : e) })); } catch {}
        finish();
      }
    });
  });
}
