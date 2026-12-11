import { useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ChevronLeft, Download, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useUserLang } from "@/lib/authI18n";
import { loadPreviewFile, type PreviewFileData } from "@/lib/previewFile";
import { downloadSavedFile } from "@/lib/computer/artifactClient";
import "@/styles/ceyo.css";

/** A load that never settles left the page stuck with no way out. After this
 *  long the page errors with a retry. */
const LOAD_TIMEOUT_MS = 15_000;
const DRAWING_EXT = /\.(svg|html?)$/i;

/** State a chat card or the Library may pass when the id alone cannot load
 *  the file (e.g. a "file:<name>" pseudo-id or content already in hand).
 *  It does not survive a reload — then the id lookup runs instead. */
type PreviewLocationState = { name?: string; mime?: string; url?: string; content?: string } | null;

/**
 * Dedicated file preview page: /library/preview/:id. Documents, PDFs, text
 * and drawings open here as a full page — never inline in chat and never in
 * a modal. Images and videos normally open in the MediaLightbox popup, but
 * this page still renders them so a deep link always shows the file.
 */
export default function FilePreviewPage() {
  const { id = "" } = useParams<{ id: string }>();
  const location = useLocation();
  const state = (location.state || null) as PreviewLocationState;
  const goBack = useSmartBack("/library");
  const lang = useUserLang();
  const ar = lang === "ar-eg";
  const [file, setFile] = useState<PreviewFileData | null>(null);
  const [name, setName] = useState(state?.name || "File");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [showSource, setShowSource] = useState(false);
  const loadAttempt = useRef(0);
  const fileRef = useRef<PreviewFileData | null>(null);
  fileRef.current = file;

  useEffect(() => {
    return () => {
      if (fileRef.current?.kind === "binary") URL.revokeObjectURL(fileRef.current.url);
    };
    // Mount-only: the page's file never changes after it renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = async () => {
    const attempt = ++loadAttempt.current;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      if (loadAttempt.current !== attempt) return;
      setLoading(false);
      setError("This file is taking too long to load.");
    }, LOAD_TIMEOUT_MS);
    try {
      let next: PreviewFileData | null = null;
      if (state?.url) {
        const r = await fetch(state.url);
        if (!r.ok) throw new Error("Could not load this file.");
        const blob = await r.blob();
        next = { kind: "binary", url: URL.createObjectURL(blob), mime: state.mime || blob.type || "application/octet-stream", name: state.name || "File" };
      } else if (state?.content !== undefined) {
        next = { kind: "text", content: state.content, mime: state.mime || "text/plain", name: state.name || "File" };
      } else if (id) {
        next = await loadPreviewFile(id, "File");
      }
      if (loadAttempt.current !== attempt) return;
      if (!next) throw new Error("Could not load this file.");
      if (fileRef.current?.kind === "binary") URL.revokeObjectURL(fileRef.current.url);
      setFile(next);
      setName(next.name);
      setError("");
    } catch {
      if (loadAttempt.current === attempt) setError("Could not load this file.");
    } finally {
      clearTimeout(timer);
      if (loadAttempt.current === attempt) setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // Mount-only: the page's file never changes after it renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const download = async () => {
    if (file?.kind === "binary") {
      const a = document.createElement("a");
      a.href = file.url;
      a.download = name;
      a.click();
      return;
    }
    if (file?.kind === "text") {
      const url = URL.createObjectURL(new Blob([file.content], { type: `${file.mime};charset=utf-8` }));
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (id && !id.startsWith("file:")) {
      await downloadSavedFile({ id, name }).catch(() => setError("Could not download this file."));
    }
  };

  const mime = file?.kind === "binary" ? file.mime : file?.mime || state?.mime || "";
  const content = file?.kind === "text" ? file.content : "";
  const drawing = mime === "image/svg+xml" || mime === "text/html" || DRAWING_EXT.test(name);

  return (
    <section className="cx-sub">
      <header className="cx-sub-head">
        <button type="button" className="cx-circle cx-glass cx-lg" aria-label={ar ? "رجوع" : "Back"} onClick={goBack}>
          <ChevronLeft size={22} />
        </button>
        <h1 className="min-w-0 flex-1 truncate">{name}</h1>
        {/* Same 44px glass circle as Back, pushed to the far end so the two
            actions sit apart with the title centered between them. */}
        <button
          type="button"
          className="cx-circle cx-glass cx-lg ms-auto"
          aria-label={ar ? "تنزيل الملف" : "Download file"}
          title={ar ? "تنزيل الملف" : "Download file"}
          onClick={() => void download()}
        >
          <Download size={20} />
        </button>
      </header>
      <div className="px-4 pb-8 pt-2">
        {loading ? (
          <><div className="h-8 animate-pulse bg-muted" /><p className="mt-2 text-sm text-muted-foreground">Loading file…</p></>
        ) : error ? (
          <div role="alert">
            <p>{error}</p>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => void load()}>
              <RotateCcw size={14} />Try again
            </Button>
          </div>
        ) : !file ? (
          <p className="text-muted-foreground">Could not load this file.</p>
        ) : file.kind === "binary" && file.mime.startsWith("video/") ? (
          <video controls autoPlay className="max-h-[75vh] w-full" src={file.url} />
        ) : file.kind === "binary" && file.mime.startsWith("image/") ? (
          <img className="mx-auto max-h-[75vh] w-auto max-w-full object-contain" alt={name} src={file.url} />
        ) : file.kind === "binary" && file.mime.startsWith("audio/") ? (
          <audio controls className="w-full" src={file.url} />
        ) : file.kind === "binary" && file.mime === "application/pdf" ? (
          <object data={file.url} type="application/pdf" className="h-[70vh] w-full border-0">
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <p className="text-sm">PDF preview isn't available here.</p>
              <Button variant="ghost" size="sm" onClick={() => void download()}>
                <Download size={14} />Download PDF
              </Button>
            </div>
          </object>
        ) : drawing && content ? (
          <>
            <div className="mb-2 flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowSource((v) => !v)}>
                {showSource ? "View preview" : "View source"}
              </Button>
            </div>
            {showSource
              ? <pre dir="auto" className="overflow-auto whitespace-pre-wrap break-words p-3 text-sm leading-relaxed">{content}</pre>
              : <iframe sandbox="" referrerPolicy="no-referrer" title={name} srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https:;">${content}`} className="h-[70vh] w-full border-0" />}
          </>
        ) : (
          <pre dir="auto" className="overflow-auto whitespace-pre-wrap break-words p-3 text-sm leading-relaxed">{content}</pre>
        )}
      </div>
    </section>
  );
}
