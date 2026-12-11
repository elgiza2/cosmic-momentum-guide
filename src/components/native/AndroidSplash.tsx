/**
 * Android-app-only boot splash. The fur-ball logo alone, centred on pure black — no text.
 * Stays at least 3 seconds (longer if the first screen is not ready) before fading out.
 * The native splash is released on mount so this is what the user sees.
 * Never renders on the web.
 */
import { useEffect, useRef, useState } from "react";
import { isPlayApp } from "@/lib/native/playBilling";
import { isFirstScreenReady, waitForFirstScreen } from "@/lib/native/firstScreen";
import { Button } from "@/components/ui/button";
import { RotateCw } from "lucide-react";
import "@/styles/android-splash.css";

const tellNativeReady = () => {
  try { (window as unknown as { MegsyAndroid?: { appReady?: () => void } }).MegsyAndroid?.appReady?.(); } catch { /* older app build */ }
};

/** The splash stays at least this long, longer while still loading. */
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
    // Release the native launch screen right away so this splash is visible.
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
      <img className="as-logo" src="/app-icon-192.png" srcSet="/app-icon-192.png 1x, /app-icon-512.png 2x" alt="" aria-hidden="true" />
      {failed && <div className="android-splash-error" role="alert"><p>The app could not load. Try again.</p><Button variant="ghost" size="icon" aria-label="Retry loading" title="Retry loading" onClick={() => window.location.reload()}><RotateCw /></Button></div>}
    </div>
  );
}
