// eden's own analytics (José: visitors, and who goes on to book). One SQLite-backed Durable Object.
// Privacy: no cookies, nothing stored on the phone. A "visitor" is HMAC(secret, day | IP | user agent), cut to
// 16 hex chars — it changes every day and can't be turned back into an IP. Only the hash is stored.
import { DurableObject } from "cloudflare:workers";

import type { AnalyticsEvent, Stats } from "./analytics-types.ts";
export type { AnalyticsEvent, Stats };

const KEEP_DAYS = 400;

export class Analytics extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS events (
      ts INTEGER NOT NULL, day TEXT NOT NULL, visitor TEXT NOT NULL, type TEXT NOT NULL,
      film TEXT, title TEXT, cinema TEXT, installed INTEGER NOT NULL DEFAULT 0, lang TEXT, prod INTEGER NOT NULL DEFAULT 1)`);
    this.sql.exec("CREATE INDEX IF NOT EXISTS events_day ON events(day, type)");
  }

  record(day: string, visitor: string, prod: boolean, e: AnalyticsEvent): void {
    this.sql.exec(
      "INSERT INTO events (ts, day, visitor, type, film, title, cinema, installed, lang, prod) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      Date.now(), day, visitor, e.type, e.film ?? null, e.title ?? null, e.cinema ?? null, e.installed ? 1 : 0, e.lang ?? null, prod ? 1 : 0,
    );
    // Old rows out, now and then (cheap: indexed on day).
    if (Math.random() < 0.01) {
      const cutoff = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
      this.sql.exec("DELETE FROM events WHERE day < ?", cutoff);
    }
  }

  /** Aggregates for [from, to] (YYYY-MM-DD, Lisbon days). Preview/dev traffic (prod = 0) is left out unless `tests`. */
  stats(from: string, to: string, tests = false): Stats {
    const where = tests ? "day >= ? AND day <= ?" : "day >= ? AND day <= ? AND prod = 1";
    const days = this.sql.exec<Stats["days"][number]>(
      `SELECT day,
         COUNT(DISTINCT CASE WHEN type = 'visit' THEN visitor END) AS visitors,
         SUM(type = 'visit') AS visits, SUM(type = 'film') AS films, SUM(type = 'book') AS books,
         COUNT(DISTINCT CASE WHEN type = 'book' THEN visitor END) AS bookers,
         SUM(type IN ('share', 'share_app')) AS shares
       FROM events WHERE ${where} GROUP BY day ORDER BY day`, from, to).toArray();
    const sum = (k: keyof Stats["days"][number]) => days.reduce((n, d) => n + Number(d[k] ?? 0), 0);
    const installedVisitors = this.sql.exec<{ n: number }>(
      `SELECT COUNT(DISTINCT day || visitor) AS n FROM events WHERE ${where} AND type = 'visit' AND installed = 1`, from, to).one().n;
    const topFilms = this.sql.exec<{ film: string; title: string; n: number }>(
      `SELECT film, MAX(title) AS title, COUNT(*) AS n FROM events WHERE ${where} AND type = 'book' AND film IS NOT NULL
       GROUP BY film ORDER BY n DESC LIMIT 10`, from, to).toArray();
    const topCinemas = this.sql.exec<{ cinema: string; n: number }>(
      `SELECT cinema, COUNT(*) AS n FROM events WHERE ${where} AND type = 'book' AND cinema IS NOT NULL
       GROUP BY cinema ORDER BY n DESC`, from, to).toArray();
    return {
      from, to, days,
      // Visitors = sum of each day's unique visitors (the daily code can't be linked across days, by design).
      totals: { visitors: sum("visitors"), visits: sum("visits"), films: sum("films"), books: sum("books"), bookers: sum("bookers"), shares: sum("shares"), installedVisitors },
      topFilms, topCinemas,
    };
  }
}

