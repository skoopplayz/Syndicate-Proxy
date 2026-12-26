// Small HTTP(S) GET helper that connects over IPv4 only, with a hard overall timeout.
// Some hosts (for example DuckDuckGo) resolve to IPv6 first; on servers without an IPv6 route
// a normal fetch can hang until it times out. This helper looks up the A record and connects to it.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";

export type SimpleResponse = { status: number; body: Buffer; type: string };

function once(urlStr: string, timeoutMs: number, headers: Record<string, string>, redirects: number): Promise<SimpleResponse> {
  return new Promise((resolve, reject) => {
    let u: URL;
    try { u = new URL(urlStr); } catch (e) { reject(e); return; }
    if (u.protocol !== "http:" && u.protocol !== "https:") { reject(new Error("unsupported protocol")); return; }
    const mod: any = u.protocol === "http:" ? http : https;
    dns.lookup(u.hostname, { family: 4 }, (err, addr) => {
      if (err) { reject(new Error("dns " + u.hostname + ": " + err.message)); return; }
      let done = false;
      const finish = (fn: () => void) => { if (done) return; done = true; fn(); };
      const hostHeader = u.port ? `${u.hostname}:${u.port}` : u.hostname;
      let req: any;
      try {
        req = mod.request({
          host: addr,
          family: 4,
          port: u.port || (u.protocol === "http:" ? 80 : 443),
          path: u.pathname + u.search,
          method: "GET",
          servername: u.hostname,
          headers: { host: hostHeader, accept: "*/*", ...headers },
          timeout: timeoutMs,
        }, (res: any) => {
          const status = res.statusCode || 0;
          const chunks: Buffer[] = [];
          res.on("data", (c: any) => chunks.push(Buffer.from(c)));
          res.on("end", () => finish(() => {
            const loc = res.headers.location;
            if (status >= 300 && status < 400 && loc && redirects > 0) {
              let next = "";
              try { next = new URL(String(loc), urlStr).toString(); } catch { next = ""; }
              if (next) { once(next, timeoutMs, headers, redirects - 1).then(resolve, reject); return; }
            }
            resolve({ status, body: Buffer.concat(chunks), type: String(res.headers["content-type"] || "") });
          }));
          res.on("error", (e: any) => finish(() => reject(new Error("res " + addr + ": " + (e?.message || e)))));
        });
      } catch (e: any) { reject(new Error("request " + addr + ": " + (e?.message || e))); return; }
      req.on("timeout", () => { req.destroy(new Error("socket timeout")); });
      req.on("error", (e: any) => finish(() => reject(new Error("conn " + addr + ": " + (e?.message || e)))));
      req.end();
    });
  });
}

export function getIPv4(urlStr: string, timeoutMs = 6000, headers: Record<string, string> = {}, redirects = 3): Promise<SimpleResponse> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => { if (!settled) { settled = true; reject(new Error("overall timeout")); } }, timeoutMs + 250);
    once(urlStr, timeoutMs, headers, redirects).then(
      (r) => { if (!settled) { settled = true; clearTimeout(timer); resolve(r); } },
      (e) => { if (!settled) { settled = true; clearTimeout(timer); reject(e); } },
    );
  });
}
