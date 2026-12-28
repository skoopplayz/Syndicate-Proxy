// Ottaplay web API helpers for the pooled account launcher.
import crypto from "node:crypto";
import type { PoolAccount } from "./otta_accounts";

export const OTTAPLAY = "https://www.ottaplay.com";
export const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export const LOGIN_URL = `${OTTAPLAY}/login?redirect_uri=${encodeURIComponent(OTTAPLAY + "/#/platform/cloudgame")}`;
export const QUALITY: Record<number, string> = { 6: "Speed", 7: "Standard", 8: "High", 9: "Very-High", 10: "Top" };
const AES_KEY = Buffer.from("fd39e724f7c1e4b3d34bc7c72b5349c3", "utf8");
const AES_IV = Buffer.from("dd39e4a3337fe25a", "utf8");
export function decodeToken(raw: string) { try { return decodeURIComponent(raw); } catch { return raw; } }
export async function jsonFetch(url: string, init: any = {}, ms = 25000) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
  const text = await res.text(); let json: any = null; try { json = JSON.parse(text); } catch {}
  return { json, headers: res.headers, ok: res.ok, status: res.status };
}
function device(sn: string, extra: Record<string, string>) {
  return { sn, model: "Chrome/131.0.0.0", version_code: "1", version_name: "1.0.0", device_name: "My Computer", os: "web", "manufacturer;": "", ...extra };
}
async function login(acc: PoolAccount) {
  if (!acc.password) return false;
  const body = new URLSearchParams(device(crypto.randomBytes(16).toString("hex"), { email: acc.email, password: acc.password, remember: "false" }));
  const { json, headers, ok } = await jsonFetch(`${OTTAPLAY}/users/emailLogin`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", origin: OTTAPLAY, referer: LOGIN_URL, "user-agent": UA, "x-requested-with": "XMLHttpRequest" }, body });
  if (!ok || !json || json.status !== 200) return false;
  let raw = String(json.data?.user_token || "");
  const m = (headers.get("set-cookie") || "").match(/as_user_token=([^;]+)/); if (m) raw = m[1];
  if (!raw) return false;
  acc.tokenRaw = raw; acc.token = decodeToken(raw); return true;
}
export async function ensureAuth(acc: PoolAccount) {
  if (!acc.tokenRaw && acc.token) acc.tokenRaw = encodeURIComponent(acc.token);
  if (!acc.tokenRaw && !(await login(acc))) throw new Error("Could not log in this pooled Ottaplay account. Check its token or password.");
  if (!acc.token) acc.token = decodeToken(acc.tokenRaw!);
  if (!acc.sn) acc.sn = crypto.randomBytes(16).toString("hex");
}
export async function accountPost(acc: PoolAccount, pathname: string, fields: Record<string, string> = {}) {
  const body = new URLSearchParams(device(acc.sn, { user_token: acc.token || "", ...fields }));
  const { json, ok, status } = await jsonFetch(`${OTTAPLAY}${pathname}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", cookie: `as_user_token=${acc.tokenRaw || ""}`, origin: OTTAPLAY, referer: `${OTTAPLAY}/#/platform/cloudgame`, "user-agent": UA, "x-requested-with": "XMLHttpRequest", accept: "*/*" }, body });
  if (!ok) throw new Error(`Ottaplay ${pathname} failed (HTTP ${status})`);
  if (!json) throw new Error(`Ottaplay ${pathname} returned invalid JSON`);
  return json;
}
export function decryptPlayData(result: string) {
  const d = crypto.createDecipheriv("aes-256-cbc", AES_KEY, AES_IV);
  return JSON.parse(d.update(result, "base64", "utf8") + d.final("utf8"));
}
export function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }
