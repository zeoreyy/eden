// First open on a phone: the add-to-home screen per phone/browser, then the tour in the home-screen app.
// `npx tsx scripts/shoot-install.ts [baseUrl]` (default the local full stack :8799) → design/app-shots/install-*.png (390×844 @2x)
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:8799";
const out = fileURLToPath(new URL("../../design/app-shots/", import.meta.url));
mkdirSync(out, { recursive: true });
const UA = {
  "ios26-safari": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  "ios18-safari": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  "ios-chrome": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/142.0 Mobile/15E148 Safari/604.1",
  "ios-instagram": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 400.0.0.0.0 (iPhone16,2; iOS 18_6; pt_PT)",
  "android-chrome": "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36",
  "android-samsung": "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36",
  "android-facebook": "Mozilla/5.0 (Linux; Android 15; Pixel 8 Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/142.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.0;]",
};
const b = await chromium.launch();
const errors: string[] = [];
const phone = (ua: string) => b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark", serviceWorkers: "block",
  locale: "pt-PT", timezoneId: "Europe/Lisbon", userAgent: ua, isMobile: true, hasTouch: true });
const watch = (p: Page) => { p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && !/cloudflareinsights|ERR_FAILED/.test(m.text()) && errors.push(m.text())); };
async function shot(p: Page, name: string) { await p.waitForTimeout(400); await p.screenshot({ path: `${out}install-${name}.png` }); console.log(name); }
const settle = (p: Page) => p.waitForSelector(".splash", { state: "detached", timeout: 15000 });

// 1. The first-open screen, per phone/browser.
for (const [name, ua] of Object.entries(UA)) {
  const c = await phone(ua); const p = await c.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" }); await settle(p);
  await p.waitForSelector(".gate");
  await shot(p, name);
  if (await p.locator(".tour").count()) errors.push(`${name}: tour showed over the gate`);
  await c.close();
}

// 2. Android Chrome offering its own install (beforeinstallprompt): one big button → "Pronto".
{
  const c = await phone(UA["android-chrome"]);
  await c.addInitScript(() => {
    addEventListener("load", () => setTimeout(() => {
      const e = new Event("beforeinstallprompt", { cancelable: true }) as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
      e.prompt = async () => {}; e.userChoice = Promise.resolve({ outcome: "accepted" });
      dispatchEvent(e);
    }, 300));
  });
  const p = await c.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" }); await settle(p);
  await p.waitForSelector(".gate-install"); await shot(p, "android-chrome-oneTap");
  await p.locator(".gate-install").click(); await p.waitForSelector(".gate-done"); await shot(p, "android-chrome-done");
  await p.locator(".gate-skip").click(); await p.waitForTimeout(2600);
  console.log("android after install, tour in the browser:", await p.locator(".tour").count() ? "SHOWN (wrong)" : "not shown (waits for the app)");
  await c.close();
}

// 3. "Continuar no browser" → the tour runs here; reload → no gate again.
{
  const c = await phone(UA["ios26-safari"]); const p = await c.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" }); await settle(p);
  await p.locator(".gate-skip").click();
  await p.waitForSelector(".tour", { timeout: 5000 }); await shot(p, "skip-then-tour");
  await p.locator(".tour .btn-quiet").click();
  await p.reload({ waitUntil: "networkidle" }); await settle(p); await p.waitForTimeout(2600);
  console.log("after skip + reload: gate", await p.locator(".gate").count(), "tour", await p.locator(".tour").count());
  await c.close();
}

// 4. Opened from the home screen (standalone): no gate, the tour straight away.
{
  const c = await phone(UA["ios26-safari"]);
  await c.addInitScript('Object.defineProperty(navigator, "standalone", { value: true })'); // a string: tsx would inject helpers into a function
  const p = await c.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" }); await settle(p);
  await p.waitForSelector(".tour", { timeout: 5000 });
  console.log("standalone: gate", await p.locator(".gate").count(), "tour 1");
  await shot(p, "standalone-tour");
  await c.close();
}

// 5. A shared film link: the film first; the gate when it's closed, and the URL goes home.
{
  const prog = (await (await fetch(`${base}/api/programme`)).json()) as { films: { key: string }[] };
  const c = await phone(UA["ios26-safari"]); const p = await c.newPage(); watch(p);
  await p.goto(`${base}/?filme=${prog.films[0]!.key}`, { waitUntil: "networkidle" }); await settle(p);
  await p.waitForSelector(".sheet[open]"); await p.waitForTimeout(800);
  console.log("deep link: sheet open, gate", await p.locator(".gate").count());
  await p.locator(".sheet-close").click(); await p.waitForSelector(".gate");
  console.log("deep link closed: gate shown, url", new URL(p.url()).pathname + new URL(p.url()).search);
  await c.close();
}

// 6. Info sheet → "Pôr no ecrã principal" reopens it (after skipping).
{
  const c = await phone(UA["android-samsung"]);
  await c.addInitScript(() => { localStorage.setItem("eden.install.gate", "1"); localStorage.setItem("eden.tour.v1", "1"); localStorage.setItem("eden.install.dismissed", String(Date.now())); });
  const p = await c.newPage(); watch(p);
  await p.goto(base + "/", { waitUntil: "networkidle" }); await settle(p);
  await p.locator('[data-tour="info"]').click(); await p.waitForSelector(".sheet[open]"); await shot(p, "info-button");
  await p.getByRole("button", { name: "Pôr no ecrã principal" }).click(); await p.waitForSelector(".gate"); await shot(p, "info-reopened");
  await c.close();
}

console.log(errors.length ? `ERRORS:\n${errors.join("\n")}` : "no page errors");
await b.close();
