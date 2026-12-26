// DuckDuckGo autocomplete for the address bar and new-tab search box.
// The server fetches DuckDuckGo's own suggestion endpoint; the browser only calls /api/suggest.
import { getIPv4 } from "./net";

const cache = new Map<string, { at: number; list: string[] }>();
const MAX_AGE = 600000;
const AC = "https://duckduckgo.com/ac/?q=";
const HEADERS: Record<string, string> = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
  "accept": "application/json, text/javascript, */*; q=0.01",
  "accept-language": "en-US,en;q=0.9",
  "referer": "https://duckduckgo.com/",
};

function parseSuggestions(text: string): string[] {
  let raw: any;
  try { raw = JSON.parse(text); } catch { return []; }
  // type=list answers [query, [suggestion, ...]]; the default form answers [{phrase}, ...].
  const arr: any[] = Array.isArray(raw) ? (raw.length === 2 && Array.isArray(raw[1]) ? raw[1] : raw) : [];
  const list: string[] = [];
  for (const it of arr) {
    const s = typeof it === "string" ? it : Array.isArray(it) ? String(it[0] ?? "") : String(it?.phrase ?? it?.text ?? "");
    if (s && !list.includes(s)) list.push(s);
    if (list.length >= 8) break;
  }
  return list;
}

// Fetch through the local Tor SOCKS proxy with curl (set SUGGEST_SOCKS="" to fetch directly with curl).
// Some hosting providers cannot open direct connections to DuckDuckGo; Tor gives another route out.
async function viaCurl(url: string, timeoutSec: number): Promise<string> {
  const rawSocks = process.env.SUGGEST_SOCKS;
  const socks = rawSocks === undefined ? "127.0.0.1:9050" : rawSocks;
  const args: string[] = ["-sS", "--max-time", String(timeoutSec), "-A", HEADERS["user-agent"], "-H", "accept: application/json", "-H", "referer: https://duckduckgo.com/"];
  if (socks) args.push("--socks5-hostname", socks);
  args.push(url);
  let proc: any;
  try { proc = Bun.spawn(["curl", ...args], { stdout: "pipe", stderr: "pipe" }); }
  catch (e: any) { throw new Error("curl spawn: " + String(e?.message || e)); }
  const timer = setTimeout(() => { try { proc.kill(); } catch {} }, timeoutSec * 1000 + 700);
  try {
    const out = await new Response(proc.stdout).text();
    const code = await proc.exited;
    if (code !== 0 || !out) {
      let err = "";
      try { err = await new Response(proc.stderr).text(); } catch {}
      throw new Error((err.trim().split("\n").pop() || "curl exit " + code).slice(0, 100));
    }
    return out;
  } finally { clearTimeout(timer); }
}

export async function ddgSuggest(q: string, fetchMs = 3000): Promise<{ list: string[]; error?: string }> {
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < MAX_AGE) return { list: hit.list };
  const url = AC + encodeURIComponent(q) + "&type=list";
  const errors: string[] = [];
  let text = "";
  try { text = await viaCurl(url, 7); } catch (e: any) { errors.push("curl " + String(e?.message || e)); }
  if (!text) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(fetchMs) });
      if (res.ok) text = await res.text();
      else errors.push("fetch status " + res.status);
    } catch (e: any) { errors.push("fetch " + String(e?.message || e)); }
  }
  if (!text) {
    try {
      const r4 = await getIPv4(url, fetchMs, HEADERS);
      if (r4.status >= 200 && r4.status < 300) text = r4.body.toString("utf8");
      else errors.push("ipv4 status " + r4.status);
    } catch (e: any) { errors.push("ipv4 " + String(e?.message || e)); }
  }
  if (!text) return { list: [], error: errors.join("; ") };
  const list = parseSuggestions(text);
  if (cache.size > 300) cache.clear();
  cache.set(key, { at: Date.now(), list });
  return { list };
}
