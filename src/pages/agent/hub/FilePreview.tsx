import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { loadArtifact } from "@/lib/computer/artifactClient";
import { isImageFile, isMediaFile } from "@/lib/previewKind";
import { textToObjectUrl } from "@/lib/previewFile";
import { MediaLightbox } from "@/components/agent/MediaLightbox";

/** A load that never settles left the preview stuck on a disabled download
 * button with no way out. After this long the card errors with a retry. */
const LOAD_TIMEOUT_MS = 15_000;

type LoadedMedia = { url: string; mime: string; ownsUrl: boolean };

/**
 * File card in chat. Tapping it never expands inline anymore:
 * - images and videos open in the MediaLightbox popup over the chat;
 * - every other file opens the dedicated preview page (/library/preview/:id).
 * A generated image still shows a small thumbnail on the card itself; tapping
 * the thumbnail opens the lightbox at full size.
 */
export function FilePreview({ id, name, content: supplied, url: suppliedUrl, mime: suppliedMime }: { id?: string; name: string; content?: string; url?: string; mime?: string }) {
  const navigate = useNavigate();
  const [lightbox, setLightbox] = useState<LoadedMedia | null>(null);
  const [binary, setBinary] = useState<{ url: string; mime: string } | null>(null);
  const [content, setContent] = useState(supplied || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const loadAttempt = useRef(0);
  const lightboxRef = useRef<LoadedMedia | null>(null);
  lightboxRef.current = lightbox;
  const binaryRef = useRef<{ url: string; mime: string } | null>(null);
  binaryRef.current = binary;
  useEffect(() => () => {
    if (binaryRef.current) URL.revokeObjectURL(binaryRef.current.url);
    if (lightboxRef.current?.ownsUrl) URL.revokeObjectURL(lightboxRef.current.url);
    // Mount-only: revoke whatever object URLs this card still owns on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Kind comes from the MIME first — the agent's names often have no extension —
  // and from the file name second.
  const mime = binary?.mime || suppliedMime || "";
  const media = isMediaFile(name, mime);
  const image = isImageFile(name, mime);

  /** Load the file's bytes for the lightbox. Returns null on failure. */
  const ensureMedia = async (): Promise<LoadedMedia | null> => {
    if (binary) return { url: binary.url, mime: binary.mime, ownsUrl: false };
    if (suppliedUrl) {
      try {
        const r = await fetch(suppliedUrl);
        if (!r.ok) throw new Error("load failed");
        const blob = await r.blob();
        return { url: URL.createObjectURL(blob), mime: blob.type || mime, ownsUrl: true };
      } catch { /* fall through to the id lookup below */ }
    }
    if (supplied) return { url: textToObjectUrl(supplied, mime || "text/plain"), mime: mime || "text/plain", ownsUrl: true };
    if (!id) return null;
    const attempt = ++loadAttempt.current;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      if (loadAttempt.current !== attempt) return;
      setLoading(false);
      setError("This file is taking too long to load.");
    }, LOAD_TIMEOUT_MS);
    try {
      const artifact = await loadArtifact(id);
      if (loadAttempt.current !== attempt) return null;
      if (artifact) {
        const url = URL.createObjectURL(artifact.blob);
        setBinary({ url, mime: artifact.mime });
        setError("");
        return { url, mime: artifact.mime, ownsUrl: false };
      }
      const { data, error: failure } = await supabase.from("agent_documents").select("content").eq("id", id).maybeSingle();
      if (loadAttempt.current !== attempt) return null;
      if (failure || !data) throw new Error("Could not load this file.");
      setContent(data.content);
      setError("");
      return { url: textToObjectUrl(data.content, mime || "text/plain"), mime: mime || "text/plain", ownsUrl: true };
    } catch {
      if (loadAttempt.current === attempt) setError("Could not load this file.");
      return null;
    } finally {
      clearTimeout(timer);
      if (loadAttempt.current === attempt) setLoading(false);
    }
  };

  const open = async () => {
    if (loading) return;
    if (media) {
      const loaded = await ensureMedia();
      if (loaded) setLightbox(loaded);
      return;
    }
    // Documents, PDFs, text and drawings open on the dedicated preview page.
    // The page loads by id; the state carries what the card already knows so
    // pseudo-ids ("file:<name>") and supplied content still preview.
    navigate(`/library/preview/${encodeURIComponent(id || name)}`, {
      state: { name, mime: mime || undefined, url: suppliedUrl, content: supplied || content || undefined },
    });
  };

  // A generated image is the whole point of the card: load it in the
  // background so the card shows a thumbnail. Tapping the thumbnail opens
  // the lightbox; nothing expands inline in the chat.
  const autoLoaded = useRef(false);
  useEffect(() => {
    if (autoLoaded.current || supplied || !id || content || binary || !image) return;
    autoLoaded.current = true;
    void ensureMedia();
    // Mount-only: the card's kind never changes after it renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeLightbox = () => {
    if (lightbox?.ownsUrl) URL.revokeObjectURL(lightbox.url);
    setLightbox(null);
  };

  const download = async () => {
    const url = lightbox?.url || binary?.url;
    if (url) {
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      return;
    }
    if (suppliedUrl) {
      try {
        const r = await fetch(suppliedUrl);
        if (!r.ok) throw new Error("download failed");
        const blob = await r.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = objectUrl;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
        return;
      } catch { /* fall through to the id/name lookup below */ }
    }
    if (!content) {
      void import("@/lib/computer/artifactClient").then((m) => m.downloadSavedFile({ ...(id ? { id } : {}), name })).catch(() => setError("Could not download this file."));
      return;
    }
    const objectUrl = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  return (
    <div className="chat-file-preview">
      <Button variant="ghost" className="chat-file-open" disabled={loading} onClick={() => void open()}>
        <span className="chat-file-icon" aria-hidden="true"><i /><i /><b><em /><em /><em /><em /></b></span>
        <span className="chat-file-meta">
          <span>{name}</span>
          <small>{(name.split(".").pop() || "").toUpperCase() === name.toUpperCase() ? "Page" : (name.split(".").pop() || "").toUpperCase()}</small>
        </span>
      </Button>
      {binary && image && (
        <button type="button" className="block w-full cursor-pointer" aria-label={`View ${name} full size`} onClick={() => setLightbox({ url: binary.url, mime: binary.mime, ownsUrl: false })}>
          <img className="max-h-44 w-full object-cover" alt={name} src={binary.url} />
        </button>
      )}
      {error && (
        <div role="alert" className="px-4 pb-3">
          <p className="text-sm">{error}</p>
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => void open()}>
            <RotateCcw size={14} />Try again
          </Button>
        </div>
      )}
      {lightbox && (
        <MediaLightbox
          open
          onClose={closeLightbox}
          name={name}
          url={lightbox.url}
          mime={lightbox.mime}
          onDownload={() => void download()}
        />
      )}
    </div>
  );
}

/** A file attached to a message (not a saved file card). Nothing expands
 *  inline in the chat anymore:
 *  - images and videos open in the MediaLightbox popup;
 *  - text files open on the dedicated preview page (/library/preview/:id),
 *    like the main file card, carrying the text in the navigation state;
 *  - anything else downloads on tap instead of showing "Preview unavailable". */
export function AttachmentPreview({ file }: { file: File }) {
  const navigate = useNavigate();
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [lightbox, setLightbox] = useState(false);
  useEffect(() => {
    let active = true;
    if (/^(image|video)\//.test(file.type)) {
      const next = URL.createObjectURL(file);
      setUrl(next);
      return () => URL.revokeObjectURL(next);
    }
    if (file.size <= 100000 && /\.(txt|md|csv|json|js|ts|py|html|css|sql)$/i.test(file.name)) void file.text().then((value) => { if (active) setText(value); });
    return () => { active = false; };
  }, [file]);
  const isMedia = /^(image|video)\//.test(file.type);
  const isTextFile = /\.(txt|md|csv|json|js|ts|py|html|css|sql)$/i.test(file.name);
  const open = async () => {
    if (isMedia) { setLightbox(true); return; }
    if (isTextFile) {
      const content = text || (await file.text().catch(() => ""));
      navigate(`/library/preview/${encodeURIComponent(`file:${file.name}`)}`, {
        state: { name: file.name, mime: file.type || "text/plain", content },
      });
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <div className="chat-attachment">
      <button type="button" className="chat-attachment-open" onClick={() => void open()}>
        <span>{file.name}</span>
        {url ? (file.type.startsWith("video/") ? <video src={url} muted playsInline /> : <img src={url} alt={file.name} />) : null}
      </button>
      {lightbox && url && (
        <MediaLightbox open onClose={() => setLightbox(false)} name={file.name} url={url} mime={file.type} />
      )}
    </div>
  );
}
