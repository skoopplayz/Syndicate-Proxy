// Ottaplay catalog + game key resolution for the account-pool launcher.
const OTTAPLAY = "https://www.ottaplay.com";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const KYRO_PORT = Number(process.env.KYRO_PORT || 3012);
type Game = { id: number; key: string; name: string; img: string; labels: string[]; vip: number };
let cache: { at: number; games: Game[] } | null = null;
const keyCache = new Map<string, string>();

function sn() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join(""); }
export function deviceParams(s: string, extra: Record<string, string> = {}) {
  return { sn: s || sn(), model: "Chrome/131.0.0.0", version_code: "1", version_name: "1.0.0", device_name: "My Computer", os: "web", "manufacturer;": "", ...extra };
}
async function jsonFetch(url: string, init: any = {}, ms = 25000) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
  const text = await res.text();
  let json: any = null; try { json = JSON.parse(text); } catch {}
  return { res, json };
}
export async function publicGet(pathname: string, params: Record<string, string> = {}) {
  const q = new URLSearchParams(deviceParams(sn(), params));
  const { res, json } = await jsonFetch(`${OTTAPLAY}${pathname}?${q}`, { headers: { "user-agent": UA, accept: "application/json" } });
  if (!res.ok || !json || json.status !== 200) throw new Error(`Ottaplay ${pathname} failed (HTTP ${res.status}${json?.msg ? ": " + json.msg : ""})`);
  return json;
}
async function fromKyro(): Promise<Game[]> {
  const { res, json } = await jsonFetch(`http://127.0.0.1:${KYRO_PORT}/otta/v1/games`, {}, 30000);
  if (!res.ok || !Array.isArray(json?.games)) throw new Error("kyro catalog unavailable");
  return json.games.filter((g: any) => Number(g.vip) !== 1 && g.id).map((g: any) => ({ id: Number(g.id), key: String(g.key || keyCache.get(String(g.id)) || ""), name: String(g.name || "Game " + g.id), img: String(g.img || g.icon || ""), labels: Array.isArray(g.labels) ? g.labels : [], vip: Number(g.vip) || 2 }));
}
async function fromOttaplay(): Promise<Game[]> {
  const json = await publicGet("/game/gameList", { page: "1", page_size: "500", label_name: "", game_name: "", platform: "3" });
  const rows = json.data?.data || [];
  return rows.filter((r: any) => r && r.id && Number(r.is_vip) !== 1).map((r: any) => ({ id: Number(r.id), key: keyCache.get(String(r.id)) || "", name: String(r.game_name || "Game " + r.id).trim(), img: String(r.game_main_img || r.game_recommend_img || r.game_icon || ""), labels: (r.has_game_labels || []).map((l: any) => l?.label_name).filter(Boolean), vip: Number(r.is_vip) || 2 }));
}
export async function getCatalog(refresh = false): Promise<Game[]> {
  if (!refresh && cache && Date.now() - cache.at < 10 * 60_000) return cache.games;
  let games: Game[] = [];
  try { games = await fromKyro(); } catch { try { games = await fromOttaplay(); } catch { if (cache) return cache.games; throw new Error("Could not load the Ottaplay game list."); } }
  const seen = new Set<number>();
  games = games.filter((g) => { if (!g.id || seen.has(g.id)) return false; seen.add(g.id); return true; });
  for (const g of games) if (g.key) keyCache.set(String(g.id), g.key);
  cache = { at: Date.now(), games };
  return games;
}
export async function resolveGame(input: { game_id?: any; game_key?: any; title?: any }): Promise<Game> {
  const id = Number(input.game_id) || 0;
  let key = typeof input.game_key === "string" && /^[a-z0-9_]{2,32}$/i.test(input.game_key) ? input.game_key : "";
  const games = await getCatalog().catch(() => [] as Game[]);
  let found = games.find((g) => g.id === id);
  let name = typeof input.title === "string" && input.title.trim() ? input.title.trim() : found?.name || "";
  if (id && !key) {
    key = keyCache.get(String(id)) || found?.key || "";
    if (!key) {
      try {
        const json = await publicGet("/pages/gameDetail", { gid: String(id) });
        const d = json.data || {};
        if (d.game_key) { key = String(d.game_key); keyCache.set(String(id), key); if (!name && d.game_name) name = String(d.game_name).trim(); }
      } catch {}
    }
  }
  if (!key) throw new Error("Could not find the Ottaplay game key for this game.");
  if (!name) name = `Game ${id || key}`;
  return { id: id || Number(found?.id) || 0, key, name, img: found?.img || "", labels: found?.labels || [], vip: found?.vip || 2 };
}
export const OTTA_LOGIN_URL = `${OTTAPLAY}/login?redirect_uri=${encodeURIComponent(OTTAPLAY + "/#/platform/cloudgame")}`;
