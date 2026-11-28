import { describe, expect, it } from "vitest";
import { isBot, parseEvent, sameSecret, visitorId } from "../src/analytics-core.ts";

describe("analytics", () => {
  it("accepts only known event types and trims fields", () => {
    expect(parseEvent({ type: "book", film: "tmdb-1", title: "x".repeat(500), cinema: "nos-colombo", installed: true, lang: "pt" }))
      .toEqual({ type: "book", film: "tmdb-1", title: "x".repeat(140), cinema: "nos-colombo", installed: true, lang: "pt" });
    expect(parseEvent({ type: "delete_everything" })).toBeUndefined();
    expect(parseEvent("nope")).toBeUndefined();
  });

  it("gives a stable code per day, a different one the next day, and never the IP", async () => {
    const a = await visitorId("secret", "2026-11-28", "1.2.3.4", "Safari");
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(await visitorId("secret", "2026-11-28", "1.2.3.4", "Safari")).toBe(a);
    expect(await visitorId("secret", "2026-11-29", "1.2.3.4", "Safari")).not.toBe(a);
    expect(a).not.toContain("1.2.3.4");
  });

  it("skips bots and link-preview fetchers", () => {
    expect(isBot("WhatsApp/2.23")).toBe(true);
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Safari/604.1")).toBe(false);
  });

  it("compares the dashboard key safely", () => {
    expect(sameSecret("abc", "abc")).toBe(true);
    expect(sameSecret("abc", "abd")).toBe(false);
    expect(sameSecret("abc", "ab")).toBe(false);
  });
});
