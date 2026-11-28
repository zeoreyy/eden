// eden Worker: static web app (assets) + GET /api/programme from KV, share links (/s/…), and eden's own
// analytics (POST /api/e from the app, GET /api/stats for the /painel dashboard).
// The scraper (GitHub Actions) writes the whole programme as one JSON value; this only reads it.

// Same key the scraper writes (scraper/src/publish.ts). Not exported: every export of the main module must be a handler.
const PROGRAMME_KEY = "programme:v1";

import { CINEMA_BY_ID } from "@eden/shared";
import { sharePage } from "./share.ts";
import { Analytics } from "./analytics.ts";
import { isBot, lisbonDay, parseEvent, sameSecret, visitorId } from "./analytics-core.ts";

/** The Durable Object class must be exported by the main module. */
export { Analytics };

/** Only the public address counts; previews and local dev are recorded but left out of the dashboard. */
const PROD_HOST = "eden.zeorey.workers.dev";
const analytics = (env: Env) => env.ANALYTICS.get(env.ANALYTICS.idFromName("v1"));

const json = (body: unknown, status: number, cache = "no-store") =>
  Response.json(body, { status, headers: { "Cache-Control": cache } });

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // Analytics event from the app (sendBeacon). Answer at once; record in the background.
    if (pathname === "/api/e" && request.method === "POST") {
      const ua = request.headers.get("User-Agent") ?? "";
      const secret = env.ANALYTICS_KEY;
      if (secret && !isBot(ua)) {
        const event = parseEvent(await request.json().catch(() => null));
        if (event) {
          const day = lisbonDay();
          const ip = request.headers.get("CF-Connecting-IP") ?? "";
          ctx.waitUntil(visitorId(secret, day, ip, ua).then((v) => analytics(env).record(day, v, url.host === PROD_HOST, event)));
        }
      }
      return new Response(null, { status: 204 });
    }

    // Dashboard data. Authorization: Bearer <ANALYTICS_KEY>. ?from=YYYY-MM-DD&to=YYYY-MM-DD
    if (pathname === "/api/stats") {
      const key = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
      if (!env.ANALYTICS_KEY || !sameSecret(key, env.ANALYTICS_KEY)) return json({ error: "unauthorized" }, 401);
      const day = /^\d{4}-\d{2}-\d{2}$/;
      const to = day.test(url.searchParams.get("to") ?? "") ? url.searchParams.get("to")! : lisbonDay();
      const from = day.test(url.searchParams.get("from") ?? "") ? url.searchParams.get("from")! : lisbonDay(new Date(Date.now() - 29 * 86_400_000));
      const stats = await analytics(env).stats(from, to, url.searchParams.get("testes") === "1");
      // Names for the dashboard (the DO only stores ids).
      const named = { ...stats, topCinemas: stats.topCinemas.map((c) => ({ ...c, name: CINEMA_BY_ID.get(c.cinema)?.name ?? c.cinema })) };
      return json(named, 200);
    }

    if (pathname === "/api/programme") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
      }
      // Streamed, not buffered (~1 MB). cacheTtl keeps hot reads at the edge; data changes ≤ 3×/day.
      const body = await env.PROGRAMME.get(PROGRAMME_KEY, { type: "stream", cacheTtl: 300 });
      if (!body) return json({ error: "programme not published yet" }, 503);
      return new Response(request.method === "HEAD" ? null : body, {
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=600" },
      });
    }

    if (pathname.startsWith("/api/")) return json({ error: "not found" }, 404);

    // Share links: /s/<session id> → poster preview for WhatsApp, then the app with that session lit.
    if (pathname.startsWith("/s/")) {
      const origin = new URL(request.url).origin;
      const id = pathname.slice(3).split("/")[0] ?? "";
      // ~1 MB, bounded; read as text so only the one session + film are parsed (see share.ts).
      const text = await env.PROGRAMME.get(PROGRAMME_KEY, { type: "text", cacheTtl: 300 });
      const html = text ? sharePage(text, id, origin) : undefined;
      if (!html) return Response.redirect(`${origin}/`, 302); // past or unknown session: just open eden
      return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
