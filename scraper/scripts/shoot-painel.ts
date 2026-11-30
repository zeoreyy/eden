// End-to-end check of eden's own analytics on the local full stack (npm run dev -w worker → :8799):
// a scripted visitor opens the app, two films, taps sessions through to the cinemas, shares one;
// then /painel?testes=1 is opened with the key → design/app-shots/painel*.png. `npx tsx scripts/shoot-painel.ts [base]`
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:8799";
const key = readFileSync(fileURLToPath(new URL("../../worker/.dev.vars", import.meta.url)), "utf8").match(/ANALYTICS_KEY=(\w+)/)![1]!;
const out = fileURLToPath(new URL("../../design/app-shots/", import.meta.url));
const b = await chromium.launch();

// A visitor (tour already seen), on a phone-sized screen.
// A normal phone UA: the Worker skips headless/bot user agents (that filter is tested separately).
const v = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"],
  userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
await v.addInitScript(() => { localStorage.setItem("eden.tour.v1", "1"); localStorage.setItem("eden.install.gate", "1"); });
const p = await v.newPage();
await p.goto(base + "/", { waitUntil: "networkidle" });
await p.waitForSelector(".splash", { state: "detached" });
for (const i of [0, 1]) {
  await p.locator(".list .film-head h3 button").nth(i).click();
  await p.waitForSelector(".sheet[open]");
  const [tab] = await Promise.all([v.waitForEvent("page"), p.locator(".sheet .chip").first().click()]); // tap a time → cinema's site
  await tab.close();
  if (i === 0) await p.locator(".sheet .chip-share").first().click();
  await p.locator(".sheet-close").click();
}
await p.waitForTimeout(1000); // let the beacons land
await v.close();

// The dashboard, desktop and phone.
for (const [name, viewport] of [["painel", { width: 1100, height: 1300 }], ["painel-phone", { width: 390, height: 844 }]] as const) {
  const c = await b.newContext({ viewport, deviceScaleFactor: name === "painel" ? 1 : 2, colorScheme: "dark" });
  const d = await c.newPage();
  const errors: string[] = [];
  d.on("pageerror", (e) => errors.push(e.message));
  await d.goto(base + "/painel/?testes=1", { waitUntil: "networkidle" });
  await d.locator("#k").fill(key);
  await d.locator(".gate .btn").click();
  await d.waitForSelector(".tiles");
  await d.locator("#c-vis .hit").last().hover();
  await d.waitForTimeout(300);
  await d.screenshot({ path: `${out}${name}.png`, fullPage: name === "painel" });
  const tiles = await d.locator(".tile").allInnerTexts();
  console.log(name, errors.length ? `errors: ${errors.join("; ")}` : "no errors", "|", tiles.map((t) => t.replace(/\n/g, " ")).join(" | "));
  await c.close();
}
await b.close();
