// Goose AI backend, adapted from github.com/x8rr/goose.ai (duck.ai scraper, free).
// The browser solves the duck.ai VQD challenge and sends the hash with each message.
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export const GOOSE_MODELS = [
  { id: "gpt-6-luna", name: "GPT-6 Luna", provider: "OpenAI" },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", provider: "Anthropic" },
  { id: "mistral-small-2603", name: "Mistral Small", provider: "Mistral AI" },
  { id: "gpt-5.4-mini", name: "GPT 5.4 Mini", provider: "OpenAI" },
  { id: "tinfoil/gemma4-31b", name: "Gemma 4 31B", provider: "Google" },
  { id: "tinfoil/gpt-oss-120b", name: "GPT OSS 120B", provider: "Tinfoil" },
];
const DEFAULT_MODEL = GOOSE_MODELS[0].id;

let sessionCookies: Record<string, string> = {};
let sessionAt = 0;
const SESSION_TTL = 5 * 60 * 1000;
let feVersion: string | null = null;
let feAt = 0;

function captureCookies(res: Response) {
  try {
    const list: string[] = typeof (res.headers as any).getSetCookie === "function"
      ? (res.headers as any).getSetCookie()
      : res.headers.get("set-cookie") ? [res.headers.get("set-cookie") as string] : [];
    for (const raw of list) {
      const first = String(raw).split(";")[0];
      const eq = first.indexOf("=");
      if (eq > 0) sessionCookies[first.slice(0, eq).trim()] = first.slice(eq + 1).trim();
    }
  } catch {}
}
function cookieHeader() {
  return Object.entries(sessionCookies).map(([k, v]) => `${k}=${v}`).join("; ");
}
function browserHeaders(extra: Record<string, string> = {}) {
  const c = cookieHeader();
  return { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", ...(c ? { Cookie: c } : {}), ...extra };
}
async function ensureSession() {
  if (sessionAt && Date.now() - sessionAt < SESSION_TTL) return;
  sessionAt = 0;
  try {
    const res = await fetch("https://duck.ai/", {
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" },
      signal: AbortSignal.timeout(15000),
    });
    captureCookies(res);
    await res.text().catch(() => {});
  } catch {}
  sessionAt = Date.now();
}
async function refreshAuth() {
  const common = browserHeaders({ Accept: "*/*", Origin: "https://duck.ai", Referer: "https://duck.ai/" });
  try {
    const t = await fetch("https://duck.ai/duckchat/v1/auth/token", { headers: common, signal: AbortSignal.timeout(15000) });
    captureCookies(t);
    await t.text().catch(() => {});
    const c = await fetch("https://duck.ai/duckchat/v1/capabilities", { headers: browserHeaders({ Accept: "*/*", Origin: "https://duck.ai", Referer: "https://duck.ai/" }), signal: AbortSignal.timeout(15000) });
    captureCookies(c);
    await c.text().catch(() => {});
  } catch {}
}
function resetSession() {
  sessionCookies = {};
  sessionAt = 0;
}
async function getFeVersion(): Promise<string> {
  if (feVersion && Date.now() - feAt < 600000) return feVersion;
  try {
    const res = await fetch("https://duck.ai/", { headers: { Accept: "text/html", "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
    const html = await res.text();
    const m = html.match(/data-version-tag="([^"]+)"/) || html.match(/serp_\d{8}_\d{6}_ET-[a-f0-9]+/);
    if (m) { feVersion = m[1] || m[0]; feAt = Date.now(); return feVersion!; }
  } catch {}
  feVersion = "serp_20261215_161530_ET-855157a07906113c27055f46112647fd353af42f";
  feAt = Date.now();
  return feVersion;
}
async function fetchStatus(): Promise<{ status: number; challenge: string | null }> {
  const res = await fetch("https://duck.ai/duckchat/v1/status", {
    headers: browserHeaders({ "x-vqd-accept": "1", "Cache-Control": "no-store", Accept: "*/*" }),
    signal: AbortSignal.timeout(15000),
  });
  captureCookies(res);
  const challenge = res.headers.get("x-vqd-hash-1") || res.headers.get("X-Vqd-Hash-1");
  await res.text().catch(() => {});
  return { status: res.status, challenge };
}
async function freshVqdChallenge(): Promise<{ challengeB64: string; feVersion: string; ua: string }> {
  await ensureSession();
  await refreshAuth();
  let r = await fetchStatus();
  if (r.status === 418 || r.status === 403) {
    resetSession();
    await ensureSession();
    await refreshAuth();
    r = await fetchStatus();
  }
  if (r.status !== 200) throw new Error("duck.ai status " + r.status);
  if (!r.challenge) throw new Error("No VQD hash in response");
  return { challengeB64: r.challenge, feVersion: await getFeVersion(), ua: UA };
}
function randomHex(len: number) {
  const bytes = new Uint8Array(len / 2);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function feSignals() {
  const s = { start: Date.now(), events: [{ name: "startNewChat_free", delta: 30 + Math.floor(Math.random() * 50) }, { name: "action", delta: 500 + Math.floor(Math.random() * 500), trusted: true }], end: 1000 + Math.floor(Math.random() * 2000) };
  return Buffer.from(JSON.stringify(s)).toString("base64");
}
async function chat(messages: { role: string; content: string }[], model: string, vqdHash: string) {
  await ensureSession();
  await refreshAuth();
  const fe = await getFeVersion();
  const duckMessages = messages.map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.role === "user" ? [{ type: "text", text: String(m.content || "") }] : String(m.content || ""),
  }));
  const body = JSON.stringify({
    model: model || DEFAULT_MODEL,
    messages: duckMessages,
    canUseTools: true,
    reasoningEffort: "none",
    canUseApproxLocation: null,
    canDelegateImageGeneration: null,
    replySuggestionsVersion: 1,
    canShowGreeting: false,
  });
  const res = await fetch("https://duck.ai/duckchat/v1/chat", {
    method: "POST",
    headers: browserHeaders({
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
      Origin: "https://duck.ai",
      Referer: "https://duck.ai/",
      "X-Vqd-Hash-1": vqdHash,
      "x-duckai-continuation": "resubmit-context",
      "x-duckai-consent-purposes": "user-location,image-generation,web-search",
      "x-duckai-tool-approval": "web-search",
      "x-duckai-response-id": crypto.randomUUID(),
      "x-fe-version": fe,
      "x-fe-signals": feSignals(),
      "x-ddg-journey-id": randomHex(32),
      "Sec-Fetch-Dest": "empty",
      "Sec-Fetch-Mode": "cors",
      "Sec-Fetch-Site": "same-origin",
      "Sec-GPC": "1",
      Priority: "u=0",
    }),
    body,
    signal: AbortSignal.timeout(90000),
  });
  captureCookies(res);
  return { status: res.status, text: await res.text() };
}

export function registerAI(app: any) {
  app.get("/api/ai/vqd", async (_req: any, reply: any) => {
    try {
      reply.header("cache-control", "no-store");
      return await freshVqdChallenge();
    } catch (err: any) {
      return reply.code(502).send({ error: "AI service is not reachable: " + (err?.message || err) });
    }
  });
  app.post("/api/ai", async (req: any, reply: any) => {
    const body = (req.body || {}) as any;
    const msgs: { role: string; content: string }[] = Array.isArray(body.messages)
      ? body.messages.filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-16)
      : [];
    const last = [...msgs].reverse().find((m) => m.role === "user");
    if (!last || !last.content.trim()) return reply.code(400).send({ error: "empty message" });
    const vqdHash = typeof body.vqdHash === "string" ? body.vqdHash : "";
    if (!vqdHash) return reply.code(400).send({ error: "Missing VQD hash", retry: true });
    const model = GOOSE_MODELS.some((m) => m.id === body.model) ? body.model : DEFAULT_MODEL;
    try {
      let r = await chat(msgs, model, vqdHash);
      if (r.status === 418 || r.status === 403) {
        resetSession();
        return reply.code(409).send({ error: "The AI session expired. Retrying.", retry: true });
      }
      if (r.status !== 200) return reply.code(502).send({ error: "AI service error " + r.status + ": " + r.text.slice(0, 200) });
      let out = "";
      for (const line of r.text.split("\n")) {
        const t = line.trim();
        if (!t.startsWith("data: ")) continue;
        const data = t.slice(6).trim();
        if (!data || data === "[DONE]" || data.startsWith("[")) continue;
        try {
          const p = JSON.parse(data);
          if (p.role === "assistant" && typeof p.message === "string") out += p.message;
        } catch {}
      }
      out = out.trim();
      if (!out) return reply.code(502).send({ error: "The AI returned an empty answer. Try again." });
      return { reply: out.slice(0, 12000), model };
    } catch (err: any) {
      return reply.code(502).send({ error: "AI request failed: " + (err?.message || err) });
    }
  });
}
