/**
 * eden's own analytics (José's dashboard at /painel): visits, films opened, taps to booking, shares.
 * Anonymous by design — no cookies, nothing stored on the phone; the Worker turns each request into a code that
 * changes every day. `sendBeacon` still delivers when the tap opens the cinema's site.
 */
import { isStandalone } from "./device.ts";

type EventType = "visit" | "film" | "book" | "share" | "share_app";
const OFF = "eden.notrack"; // set from /painel: "não contar este aparelho"

export function track(type: EventType, props: { film?: string; title?: string; cinema?: string } = {}): void {
  try { if (localStorage.getItem(OFF) === "1") return; } catch { /* storage blocked: still count */ }
  const body = JSON.stringify({ type, ...props, installed: isStandalone(), lang: document.documentElement.lang });
  try {
    if (navigator.sendBeacon?.("/api/e", new Blob([body], { type: "application/json" }))) return;
  } catch { /* fall through */ }
  void fetch("/api/e", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
}
