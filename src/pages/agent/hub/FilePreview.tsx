import { useEffect, useRef, useState } from "react";
import { Download, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { loadArtifact } from "@/lib/computer/artifactClient";

/** A load that never settles left the preview stuck on a disabled download
 * button with no way out. After this long the card errors with a retry. */
const LOAD_TIMEOUT_MS = 15_000;
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
const DRAWING_EXT = /\.(svg|html?)$/i;

export function FilePreview({ id, name, content: supplied, url: suppliedUrl, mime: suppliedMime }: { id?: string; name: string; content?: string; url?: string; mime?: string }) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(supplied || "");
  const [error, setError] = useState("");
  const [binary, setBinary] = useState<{ url: string; mime: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const loadAttempt = useRef(0);
  useEffect(() => () => { if (binary) URL.revokeObjectURL(binary.url); }, [binary]);
  // Kind comes from the MIME first — the agent's names often have no extension —
  // and from the file name second.
  const mime = binary?.mime || suppliedMime || "";
  const drawing = mime === "image/svg+xml" || mime === "text/html" || DRAWING_EXT.test(name);
  const isImage = mime.startsWith("image/") || IMAGE_EXT.test(name);
  const [showSource, setShowSource] = useState(false);
  const load = async () => {
    setOpen(true);
    if (supplied || !id || content || binary) return;
    const attempt = ++loadAttempt.current;
    setLoading(true); setError("");
    const timer = setTimeout(() => {
      if (loadAttempt.current !== attempt) return;
      setLoading(false);
      setError("This file is taking too long to load.");
    }, LOAD_TIMEOUT_MS);
    try {
      const artifact = await loadArtifact(id);
      if (loadAttempt.current !== attempt) return;
      if (artifact) { setBinary({ url: URL.createObjectURL(artifact.blob), mime: artifact.mime }); setError(""); return; }
      const { data, error: failure } = await supabase.from("agent_documents").select("content").eq("id", id).maybeSingle();
      if (loadAttempt.current !== attempt) return;
      if (failure || !data) throw new Error("Could not load this file.");
      setContent(data.content); setError("");
    } catch { if (loadAttempt.current === attempt) setError("Could not load this file."); }
    finally { clearTimeout(timer); if (loadAttempt.current === attempt) setLoading(false); }
  };
  // A generated image is the whole point of the card: show it inline without
  // making the user tap the file first. Other files stay collapsed.
  const autoLoaded = useRef(false);
  useEffect(() => {
    if (autoLoaded.current || supplied || !id || content || binary || !isImage) return;
    autoLoaded.current = true;
    void load();
    // Mount-only: the card's kind never changes after it renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const download = async () => {
    if (binary) {
      const a = document.createElement("a"); a.href = binary.url; a.download = name; a.click(); return;
    }
    if (suppliedUrl) {
      try {
        const r = await fetch(suppliedUrl);
        if (!r.ok) throw new Error("download failed");
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        return;
      } catch { /* fall through to the id/name lookup below */ }
    }
    if (!content) { void import("@/lib/computer/artifactClient").then((m) => m.downloadSavedFile({ ...(id ? { id } : {}), name })).catch(() => setError("Could not download this file.")); return; }
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="chat-file-preview">
    <Button variant="ghost" className="chat-file-open" onClick={() => void load()}><span className="chat-file-icon" aria-hidden="true"><i /><i /><b><em /><em /><em /><em /></b></span><span className="chat-file-meta"><span>{name}</span><small>{(name.split(".").pop() || "").toUpperCase() === name.toUpperCase() ? "Page" : (name.split(".").pop() || "").toUpperCase()}</small></span></Button>
    {open && <div className="chat-file-body"><div className="chat-file-tools">{drawing && content && !binary && <Button variant="ghost" onClick={() => setShowSource((v) => !v)}>{showSource ? "View preview" : "View source"}</Button>}<Button variant="ghost" size="icon" disabled={loading} aria-label="Download file" title="Download file" onClick={() => void download()}><Download size={17} /></Button><Button variant="ghost" size="icon" aria-label="Close preview" title="Close preview" onClick={() => setOpen(false)}><X size={17} /></Button></div>{loading ? <><div className="h-8 animate-pulse bg-muted" /><p className="mt-2 text-sm text-muted-foreground">Loading file…</p></> : error ? <div role="alert"><p>{error}</p><Button variant="ghost" size="sm" className="mt-2" onClick={() => void load()}><RotateCcw size={14} />Try again</Button></div> : binary ? binary.mime.startsWith("video/") ? <video controls className="max-w-full" src={binary.url} /> : binary.mime.startsWith("image/") ? <img className="max-w-full" alt={name} src={binary.url} /> : binary.mime.startsWith("audio/") ? <audio controls className="max-w-full" src={binary.url} /> : binary.mime === "application/pdf" ? <object data={binary.url} type="application/pdf" className="chat-pdf-preview"><div className="chat-pdf-fallback"><p>PDF preview isn't available here.</p><Button variant="ghost" size="sm" onClick={() => void download()}><Download size={14} />Download PDF</Button></div></object> : <p>{name}</p> : drawing ? showSource ? <pre dir="auto">{content}</pre> : <iframe sandbox="" referrerPolicy="no-referrer" title={name} srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https:;">${content}`} className="chat-drawing-preview" /> : <pre dir="auto">{content}</pre>}</div>}
  </div>;
}

export function AttachmentPreview({ file }: { file: File }) {
  const [url, setUrl] = useState(""); const [text, setText] = useState("");
  useEffect(() => {
    let active = true;
    if (/^(image|video)\//.test(file.type)) { const next = URL.createObjectURL(file); setUrl(next); return () => URL.revokeObjectURL(next); }
    if (file.size <= 100000 && /\.(txt|md|csv|json|js|ts|py|html|css|sql)$/i.test(file.name)) void file.text().then((value) => { if (active) setText(value); });
    return () => { active = false; };
  }, [file]);
  return <details className="chat-attachment"><summary>{file.name}</summary>{url ? file.type.startsWith("video/") ? <video controls src={url} /> : <img src={url} alt={file.name} /> : <pre>{text || "Preview unavailable"}</pre>}</details>;
}
