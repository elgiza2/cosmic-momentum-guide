import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Globe, ArrowUpRight, Download } from "lucide-react";

/** A link to a file the bot made (/home/user/out.csv, report.pdf, sandbox:/…): download it instead of navigating. */
export const FILE_LINK = /^(?:sandbox:|file:)?(?:\/home\/user\/|\.\/|\/mnt\/data\/)?[^:?#\s]*\.(csv|pdf|txt|md|json|html?|py|js|ts|xlsx?|docx?|pptx?|zip|png|jpe?g|gif|webp|svg|mp4|mov|webm|mp3|wav)$/i;

function FileDownloadLink({ name, children }: { name: string; children?: ReactNode }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const go = async () => {
    setState("busy");
    try { const { downloadSavedFile } = await import("@/lib/computer/artifactClient"); await downloadSavedFile({ name }); setState("idle"); }
    catch { setState("failed"); }
  };
  return <button type="button" className="cx-app-action" onClick={() => void go()} disabled={state === "busy"} title={state === "failed" ? "File not found" : "Download"}>
    <Download size={13} aria-hidden /> <span dir="auto">{children}</span>{state === "failed" && <small> · not found</small>}
  </button>;
}

export function ChatLink({ href, children }: { href?: string; children?: ReactNode }) {
  if (href && !/^https?:/i.test(href) && FILE_LINK.test(decodeURI(href))) return <FileDownloadLink name={decodeURI(href)}>{children}</FileDownloadLink>;
  if (href && /^\/(?!\/)[\w\-/?=&#.%]*$/.test(href)) return <Link to={href as "/"} className="cx-app-action">{children}</Link>;
  let url: URL;
  try { url = new URL(href || ""); } catch { return <>{children}</>; }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) return <>{children}</>;
  return <NamedLink key={url.hostname} url={url} label={children} />;
}

function NamedLink({ url, label }: { url: URL; label?: ReactNode }) {
  const plain = typeof label === "string" ? label : "";
  const named = plain && !/^https?:\/\//i.test(plain);
  const host = url.hostname.replace(/^www\./, "");
  let path = "";
  try { path = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || "").replace(/[-_]/g, " ").replace(/\.[a-z]{2,5}$/i, ""); } catch { /* use site name */ }
  const title = named ? plain : path ? `${path} · ${host}` : host;
  const [iconFailed, setIconFailed] = useState(false);
  // Never fetch arbitrary linked pages: avoids private-network requests and
  // repeated HTML downloads while an answer streams. Use the model's title.
  return <a href={url.href} target="_blank" rel="noopener noreferrer" title={title} className="cx-named-link" data-source-link="">
    {iconFailed ? <Globe size={14} aria-hidden /> : <img src={siteIcon(url.hostname)} alt="" width={16} height={16} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={(e) => { const img = e.currentTarget; if (!img.dataset.fb) { img.dataset.fb = "1"; img.src = siteIconFallback(url.hostname); } else setIconFailed(true); }} />}
    <span dir="auto">{title}</span><ArrowUpRight size={12} aria-hidden />
  </a>;
}
/** Favicon source for any site. DuckDuckGo's icon service is not blocked by privacy browsers (Brave shields block Google's). */
export function siteIcon(host: string, _size = 64) {
  return `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host.replace(/^www\./, ""))}.ico`;
}
/** Second favicon source used when the first fails. */
export function siteIconFallback(host: string, size = 64) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${size}`;
}
