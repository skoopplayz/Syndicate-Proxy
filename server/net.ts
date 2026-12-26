// Small HTTP(S) GET helper that connects over IPv4 only.
// Some hosts (for example DuckDuckGo) resolve to IPv6 first; on servers without an IPv6 route
// a normal fetch can hang until it times out. This helper looks up the A record and connects to it.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";

export type SimpleResponse = { status: number; body: Buffer; type: string };

export function getIPv4(urlStr: string, timeoutMs = 6000, headers: Record<string, string> = {}, redirects = 3): Promise<SimpleResponse> {
  return new Promise((resolve, reject) => {
    let u: URL;
    try { u = new URL(urlStr); } catch (e) { reject(e); return; }
    if (u.protocol !== "http:" && u.protocol !== "https:") { reject(new Error("unsupported protocol")); return; }
    const mod: any = u.protocol === "http:" ? http : https;
    dns.lookup(u.hostname, { family: 4 }, (err, addr) => {
      if (err) { reject(err); return; }
      const hostHeader = u.port ? `${u.hostname}:${u.port}` : u.hostname;
      const req = mod.request({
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
        res.on("end", () => {
          const loc = res.headers.location;
          if (status >= 300 && status < 400 && loc && redirects > 0) {
            try { getIPv4(new URL(String(loc), urlStr).toString(), timeoutMs, headers, redirects - 1).then(resolve, reject); }
            catch (e) { reject(e); }
            return;
          }
          resolve({ status, body: Buffer.concat(chunks), type: String(res.headers["content-type"] || "") });
        });
        res.on("error", reject);
      });
      req.on("timeout", () => { req.destroy(new Error("timeout")); });
      req.on("error", reject);
      req.end();
    });
  });
}
