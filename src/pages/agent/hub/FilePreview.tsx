import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { loadArtifact } from "@/lib/computer/artifactClient";

export function FilePreview({ id, name, content: supplied }: { id?: string; name: string; content?: string }) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(supplied || "");
  const [error, setError] = useState("");
  const [binary, setBinary] = useState<{ url: string; mime: string } | null>(null);
  useEffect(() => () => { if (binary) URL.revokeObjectURL(binary.url); }, [binary]);
  const drawing = /\.(svg|html?)$/i.test(name);
  const [showSource, setShowSource] = useState(false);
  const [loading, setLoading] = useState(false);
  const load = async () => {
    setOpen(true);
    if (supplied || !id || content || binary) return;
    setLoading(true); setError("");
    try {
      const artifact = await loadArtifact(id);
      if (artifact) { setBinary({ url: URL.createObjectURL(artifact.blob), mime: artifact.mime }); return; }
      const { data, error: failure } = await supabase.from("agent_documents").select("content").eq("id", id).maybeSingle();
      if (failure || !data) throw new Error("Could not load this file.");
      setContent(data.content);
    } catch { setError("Could not load this file."); } finally { setLoading(false); }
  };
  const download = () => {
    if (!content && !binary) { void import("@/lib/computer/artifactClient").then((m) => m.downloadSavedFile({ ...(id ? { id } : {}), name })).catch(() => setError("Could not download this file.")); return; }
    const url = binary?.url || URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = name; a.click(); if (!binary) setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="chat-file-preview">
    <Button variant="ghost" className="chat-file-open" onClick={() => void load()}><span className="chat-file-icon" aria-hidden="true"><i /><i /><b><em /><em /><em /><em /></b></span><span className="chat-file-meta"><span>{name}</span><small>{(name.split(".").pop() || "").toUpperCase() === name.toUpperCase() ? "Page" : (name.split(".").pop() || "").toUpperCase()}</small></span></Button>
    {open && <div className="chat-file-body"><div className="chat-file-tools">{drawing && content && !binary && <Button variant="ghost" onClick={() => setShowSource((v) => !v)}>{showSource ? "View preview" : "View source"}</Button>}<Button variant="ghost" size="icon" disabled={loading} aria-label="Download file" title="Download file" onClick={download}><Download size={17} /></Button><Button variant="ghost" size="icon" aria-label="Close preview" title="Close preview" onClick={() => setOpen(false)}><X size={17} /></Button></div>{loading ? <div className="h-8 animate-pulse bg-muted" /> : error ? <p role="alert">{error}</p> : binary ? binary.mime.startsWith("video/") ? <video controls className="max-w-full" src={binary.url} /> : binary.mime.startsWith("image/") && binary.mime !== "image/svg+xml" ? <img className="max-w-full" alt={name} src={binary.url} /> : binary.mime.startsWith("audio/") ? <audio controls className="max-w-full" src={binary.url} /> : binary.mime === "application/pdf" ? <iframe title={name} src={binary.url} className="chat-pdf-preview" /> : <p>{name}</p> : drawing ? showSource ? <pre dir="auto">{content}</pre> : <iframe sandbox="" referrerPolicy="no-referrer" title={name} srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:;">${content}`} className="chat-drawing-preview" /> : <pre dir="auto">{content}</pre>}</div>}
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