// Pure helpers for eden's analytics (no Workers runtime imports, so they're unit-testable in Node).
import type { AnalyticsEvent, EventType } from "./analytics-types.ts";
import { EVENT_TYPES } from "./analytics-types.ts";

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse/i;

/** HMAC-SHA256(secret, `${day}|${ip}|${ua}`) → 16 hex chars. */
export async function visitorId(secret: string, day: string, ip: string, ua: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${day}|${ip}|${ua}`));
  return [...new Uint8Array(sig).slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const lisbonDay = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** Validate an incoming event body; anything odd is dropped. */
export function parseEvent(body: unknown): AnalyticsEvent | undefined {
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  if (!EVENT_TYPES.includes(b.type as EventType)) return undefined;
  const str = (v: unknown, max: number) => (typeof v === "string" && v.length > 0 ? v.slice(0, max) : undefined);
  return {
    type: b.type as EventType,
    ...(str(b.film, 80) ? { film: str(b.film, 80) } : {}),
    ...(str(b.title, 140) ? { title: str(b.title, 140) } : {}),
    ...(str(b.cinema, 40) ? { cinema: str(b.cinema, 40) } : {}),
    ...(b.installed === true ? { installed: true } : {}),
    ...(b.lang === "pt" || b.lang === "en" ? { lang: b.lang } : {}),
  };
}

export const isBot = (ua: string) => !ua || BOTS.test(ua);

/** Constant-time compare for the dashboard key. */
export function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
