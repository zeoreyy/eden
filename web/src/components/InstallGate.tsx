import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "../lib/i18n.ts";
import { installEvent, isPhone, isStandalone, onInstallEvent, platform, promptInstall } from "../lib/device.ts";
import { Emblem } from "./Art.tsx";
import { ShareGlyph } from "./Session.tsx";

const GATE_KEY = "eden.install.gate"; // "1" once installed here or "Continuar no browser"
const gateDone = () => { try { return localStorage.getItem(GATE_KEY) === "1"; } catch { return true; } };
export const markGateDone = () => { try { localStorage.setItem(GATE_KEY, "1"); } catch { /* storage blocked */ } };

/** First open on a phone, in the browser: add eden to the home screen before anything else (José). */
export const needsGate = () => !isStandalone() && isPhone() && !gateDone();
export const canAddToHome = () => !isStandalone() && isPhone();

/** The buttons as people see them in their browser — they look for an icon, not a word. */
const GLYPHS: Record<string, ReactNode> = {
  more: ( // Safari 26 page menu ⋯
    <svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="8" fill="none" stroke="currentColor" strokeWidth="1.2" /><circle cx="5.2" cy="9" r="1.2" fill="currentColor" /><circle cx="9" cy="9" r="1.2" fill="currentColor" /><circle cx="12.8" cy="9" r="1.2" fill="currentColor" /></svg>
  ),
  share: <ShareGlyph size={14} />,
  add: ( // "Add to Home Screen": plus in a rounded square
    <svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="3.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M8 4.5v7M4.5 8h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
  ),
  kebab: ( // Chrome ⋮
    <svg width="8" height="16" viewBox="0 0 8 16"><circle cx="4" cy="3" r="1.4" fill="currentColor" /><circle cx="4" cy="8" r="1.4" fill="currentColor" /><circle cx="4" cy="13" r="1.4" fill="currentColor" /></svg>
  ),
  menu: ( // Samsung Internet ≡
    <svg width="16" height="14" viewBox="0 0 16 14"><path d="M2 2.5h12M2 7h12M2 11.5h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
  ),
};

/** "Toque em {share} Partilhar" → text with the button drawn inline, glued to its word. */
export function withButtons(s: string): ReactNode {
  return s.split(/(\{\w+\}\s*\S*)/).map((part, i) => {
    const m = part.match(/^\{(\w+)\}(\s*)(\S*)$/);
    if (!m || !GLYPHS[m[1]!]) return part;
    // A word after the button gets a space; punctuation ("⋯,") sits right against it.
    return <span key={i} className="nowrap"><span className="key" aria-hidden="true">{GLYPHS[m[1]!]}</span>{m[3] && /^[\p{L}\d«“(→]/u.test(m[3]) ? " " : ""}{m[3]}</span>;
  });
}

/** The add-to-home steps for this exact phone/browser, or Chrome's own one-tap install when it offers one. */
export function InstallSteps({ hint = false }: { hint?: boolean }) {
  const { t } = useT();
  const [, force] = useState(0);
  useEffect(() => onInstallEvent(() => force((n) => n + 1)), []);
  const plat = platform();
  if (installEvent()) {
    return <button type="button" className="btn-solid" onClick={() => void promptInstall()}>{t.installApp}</button>;
  }
  const steps = t.installSteps[plat] ?? [];
  const tip = hint ? t.installHint[plat] : undefined;
  return (
    <>
      <ol className="install-steps">
        {steps.map((s, i) => <li key={i}><span className="step-n">{i + 1}</span><span>{withButtons(s)}</span></li>)}
      </ol>
      {tip && <p className="install-hint">{withButtons(tip)}</p>}
    </>
  );
}

/**
 * Full screen, before the tour: "put eden on your home screen", with the steps for this phone. The tour then
 * runs in the installed app (iPhone home-screen apps start with their own fresh storage; on Android the
 * installed app has not seen the tour either). "Continuar no browser" lets people in anyway, once.
 */
export function InstallGate({ onClose, again = false }: { onClose: (installed: boolean) => void; again?: boolean }) {
  const { t } = useT();
  const [done, setDone] = useState(false);
  const [canPrompt, setCanPrompt] = useState(() => !!installEvent());
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => onInstallEvent(() => setCanPrompt(!!installEvent())), []);
  useEffect(() => {
    const ok = () => { markGateDone(); setDone(true); };
    addEventListener("appinstalled", ok);
    return () => removeEventListener("appinstalled", ok);
  }, []);
  const install = async () => { if (await promptInstall()) { markGateDone(); setDone(true); } setCanPrompt(!!installEvent()); };
  const leave = () => { markGateDone(); onClose(done); };

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="gate-box" ref={box} tabIndex={-1}>
        <Emblem size={44} bg="var(--color-sala)" />
        <h1 id="gate-title" className="gate-title">{t.gateTitle}</h1>
        <p className="gate-line">{t.gateLine}</p>
        {done ? (
          <p className="gate-done" role="status">{t.gateDone}</p>
        ) : canPrompt ? (
          <div className="gate-one">
            <button type="button" className="btn-solid gate-install" onClick={() => void install()}>{t.installApp}</button>
            <p className="install-hint">{t.gateOneTap}</p>
          </div>
        ) : (
          <InstallSteps hint />
        )}
      </div>
      <button type="button" className="gate-skip" onClick={leave}>{again || done ? t.gateClose : t.gateSkip}</button>
    </div>
  );
}
