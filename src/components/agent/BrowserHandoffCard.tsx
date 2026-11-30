import { useEffect, useState } from "react";
import { Check, ExternalLink, Globe } from "lucide-react";

/** Live browser window for sign-ins and human checks; "I'm done" resumes the bot's task. */
export function BrowserHandoffCard({ id, data, onDone }: { id: string; data: Record<string, unknown>; onDone: (message: string) => void }) {
  const url = typeof data.url === "string" && /^https:\/\//.test(data.url) ? data.url : "";
  const site = typeof data.site === "string" ? data.site.replace(/^https?:\/\//, "").split("/")[0] : "";
  const key = `ceyo_handoff_done:${id}`;
  const [done, setDone] = useState(false);
  useEffect(() => { try { setDone(localStorage.getItem(key) === "1"); } catch { /* storage unavailable */ } }, [key]);
  const finish = () => {
    setDone(true);
    try { localStorage.setItem(key, "1"); } catch { /* storage unavailable */ }
    onDone(`I finished in the browser${site ? ` on ${site}` : ""} (signed in / passed the check). Look at the page to confirm, then continue the task from the exact step you stopped at.`);
  };
  return (
    <div className="cx-card cx-handoff" aria-label="Browser needs you">
      <div className="cx-handoff-head">
        <span className="cx-app-icon"><Globe size={20} /></span>
        <span className="cx-app-text"><b>{site || "Browser"}</b><small>{done ? "Thanks — your bot is continuing" : "Sign in or complete the check, then tap I'm done"}</small></span>
      </div>
      {url && !done && (
        <iframe title="Live browser" src={url} sandbox="allow-same-origin allow-scripts allow-forms allow-popups" allow="clipboard-read; clipboard-write" className="cx-handoff-frame" />
      )}
      <div className="cx-handoff-actions">
        {done ? (
          <span className="cx-app-done"><Check size={15} />Done</span>
        ) : (
          <>
            <button type="button" className="cx-handoff-main" onClick={finish}><Check size={16} />I'm done</button>
            {url && <a className="cx-handoff-alt" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} />Open full screen</a>}
          </>
        )}
      </div>
    </div>
  );
}
