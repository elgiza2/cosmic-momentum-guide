/**
 * Android-app-only boot splash. A white robot looks around, "ceyo" is drawn beneath it, and the
 * robot stays steady for 3 seconds (longer if the first screen is not ready) before fading out.
 * The native splash is released on mount so this animation is what the user sees.
 * Never renders on the web.
 */
import { useEffect, useRef, useState } from "react";
import { isPlayApp } from "@/lib/native/playBilling";
import { isFirstScreenReady, waitForFirstScreen } from "@/lib/native/firstScreen";
import { Button } from "@/components/ui/button";
import { RotateCw } from "lucide-react";
import { AgentOrb } from "@/components/agent/AgentOrb";
import type { AgentColor } from "@/lib/agentsky/client";
import "@/styles/agent.css";
import "@/styles/android-splash.css";

const tellNativeReady = () => {
  try { (window as unknown as { MegsyAndroid?: { appReady?: () => void } }).MegsyAndroid?.appReady?.(); } catch { /* older app build */ }
};

/** One steady home-page robot; the splash stays at least this long, longer while still loading. */
const ROBOT: AgentColor = "mono";
const INTRO_MS = 3000;

export function AndroidSplash() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isPlayApp()) return;
    setShow(true);
    // App-like touch: no accidental text selection or long-press callouts outside inputs and messages.
    document.documentElement.classList.add("ceyo-native");
    // Release the native launch screen right away so the robot animation is visible.
    tellNativeReady();
    const started = Date.now();
    const ready = () => isFirstScreenReady();
    const wait = waitForFirstScreen(() => ref.current, { maxMs: 30000, ready });
    let t1: ReturnType<typeof setTimeout> | undefined;
    let t2: ReturnType<typeof setTimeout> | undefined;
    void wait.promise.then(() => {
      if (!ready()) { setFailed(true); return; }
      t1 = setTimeout(() => {
        setLeaving(true);
        t2 = setTimeout(() => setShow(false), 420);
      }, Math.max(0, INTRO_MS - (Date.now() - started)));
    });
    return () => { wait.cancel(); clearTimeout(t1); clearTimeout(t2); };
  }, []);
  if (!show) return null;
  return (
    <div ref={ref} className={`android-splash${leaving ? " is-leaving" : ""}`} role="status" aria-label="Loading Ceyo">
      <div className="as-stage">
        <div className={`as-robot${leaving ? "" : " is-intro"}`}><AgentOrb color={ROBOT} state="idle" size={132} /></div>
        <svg className="as-word" viewBox="0 0 220 70" width="176" height="56" aria-hidden="true">
          <text x="110" y="52" textAnchor="middle">ceyo</text>
        </svg>
      </div>
      {failed && <div className="android-splash-error" role="alert"><p>The app could not load. Try again.</p><Button variant="ghost" size="icon" aria-label="Retry loading" title="Retry loading" onClick={() => window.location.reload()}><RotateCw /></Button></div>}
    </div>
  );
}
