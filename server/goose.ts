// Goose AI backend. duck.ai is not reachable from the Render host, so the
// endpoint answers through a free OpenAI-compatible fallback (Pollinations)
// and keeps the Goose model picker ids. No API key is needed.
import { registerCloudFix } from "./cloudfix";
import { registerOttaPool } from "./ottapool";

export const GOOSE_MODELS = [
  { id: "gpt-6-luna", name: "GPT-6 Luna", provider: "OpenAI" },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", provider: "Anthropic" },
  { id: "mistral-small-2603", name: "Mistral Small", provider: "Mistral AI" },
  { id: "gpt-5.4-mini", name: "GPT 5.4 Mini", provider: "OpenAI" },
  { id: "tinfoil/gemma4-31b", name: "Gemma 4 31B", provider: "Google" },
  { id: "tinfoil/gpt-oss-120b", name: "GPT OSS 120B", provider: "Tinfoil" },
];
const DEFAULT_MODEL = GOOSE_MODELS[0].id;
const FALLBACK = "https://text.pollinations.ai/openai";

function cleanMessages(msgs: any): { role: string; content: string }[] {
  return (Array.isArray(msgs) ? msgs : [])
    .filter((m: any) => m && (m.role === "user" || m.role === "assistant" || m.role === "system") && typeof m.content === "string" && m.content.trim())
    .slice(-16)
    .map((m: any) => ({ role: m.role === "assistant" ? "assistant" : m.role === "system" ? "system" : "user", content: String(m.content).slice(0, 8000) }));
}

async function askFallback(messages: { role: string; content: string }[], model: string): Promise<string> {
  const sys = {
    role: "system",
    content: "You are Syndicate AI, a helpful, clear assistant inside the Syndicate browser. Answer in Markdown. Be concise and accurate. If the user asks about the page they are on, use the page URL in their message when present.",
  };
  const body = JSON.stringify({
    model: "openai-fast",
    messages: [sys, ...messages.filter((m) => m.role !== "system")],
    private: true,
    referrer: "syndicate-proxy",
    temperature: 0.6,
  });
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(FALLBACK, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body,
        signal: AbortSignal.timeout(55000),
      });
      const text = await res.text();
      if (!res.ok) { lastErr = `AI service error ${res.status}: ${text.slice(0, 160)}`; }
      else {
        try {
          const data = JSON.parse(text);
          const out = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
          if (typeof out === "string" && out.trim()) return out.trim();
          lastErr = "The AI returned an empty answer. Try again.";
        } catch { lastErr = "The AI returned an invalid answer."; }
      }
    } catch (err: any) { lastErr = "AI request failed: " + (err && err.message ? err.message : err); }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 600));
  }
  throw new Error(lastErr || "AI request failed");
}

export function registerAI(app: any) {
  // Cloud POST streaming fix (Kyro / Ottaplay createSession and friends).
  try { registerCloudFix(app); } catch (e) { console.error("cloud fix hook failed", e); }
  // Ottaplay pool launcher (/cloud.html + /api/otta/*).
  try { registerOttaPool(app); } catch (e) { console.error("otta pool registration failed", e); }

  // The browser asks for a DuckDuckGo challenge first. Answer fast in direct
  // mode so the page does not wait on a host that cannot be reached.
  app.get("/api/ai/vqd", async (_req: any, reply: any) => {
    reply.header("cache-control", "no-store");
    return { direct: true, feVersion: "", ua: "" };
  });

  app.post("/api/ai", async (req: any, reply: any) => {
    const body = (req.body || {}) as any;
    const msgs = cleanMessages(body.messages);
    const last = [...msgs].reverse().find((m) => m.role === "user");
    if (!last || !last.content.trim()) return reply.code(400).send({ error: "Write a message first." });
    const model = GOOSE_MODELS.some((m) => m.id === body.model) ? body.model : DEFAULT_MODEL;
    try {
      const replyText = await askFallback(msgs, model);
      return { reply: replyText.slice(0, 16000), model, provider: "fallback" };
    } catch (err: any) {
      return reply.code(502).send({ error: err && err.message ? err.message : "AI request failed" });
    }
  });

  app.get("/api/ai/health", async () => ({ ok: true, provider: "pollinations" }));
}
