import { lazy, memo, Suspense, useEffect, useState, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { ChatLink, FILE_LINK } from "./ChatLink";
import { MediaLightbox } from "@/components/agent/MediaLightbox";
import { splitVisualAnswer } from "./visualAnswer";
import { normalizeMathDelimiters } from "./mathAnswer";
import "katex/dist/katex.min.css";
import "@/styles/chat-previews.css";

const VisualWidget = lazy(() => import("./VisualWidget"));

/** An image the model pasted into its reply. A bot file path (/home/user/x.png)
 *  is resolved through the owner's saved artifacts — a raw <img> with that
 *  path would 404 and show a broken icon while the file card for the same
 *  file works. Web images get an error fallback instead of a broken icon.
 *  Tapping any shown image opens it in the MediaLightbox popup — images
 *  never expand inline in the chat. */
function MarkdownImage({ src, alt }: { src?: string; alt?: string }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; mime: string } | null>(null);
  const decoded = src ? (() => { try { return decodeURI(src); } catch { return src; } })() : "";
  const isFile = !!decoded && FILE_LINK.test(decoded);
  useEffect(() => {
    if (!isFile) return;
    let alive = true;
    setBusy(true);
    void import("@/lib/computer/artifactClient").then(async (m) => {
      try {
        const file = await m.loadSavedFileByName(decoded);
        if (!alive) return;
        if (file) setBlobUrl(URL.createObjectURL(file.blob));
        else setFailed(true);
      } catch {
        if (alive) setFailed(true);
      } finally {
        if (alive) setBusy(false);
      }
    });
    return () => { alive = false; };
  }, [isFile, decoded]);
  useEffect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }, [blobUrl]);
  const downloadFile = async () => {
    try {
      const { downloadSavedFile } = await import("@/lib/computer/artifactClient");
      await downloadSavedFile({ name: decoded });
    } catch {
      setFailed(true);
    }
  };
  const name = alt || "Image";
  const imageButton = (url: string, mime: string) => (
    <>
      <button type="button" className="block cursor-pointer" aria-label={`View ${name} full size`} onClick={() => setLightbox({ url, mime })}>
        <img src={url} alt={alt || ""} loading="lazy" className="cx-md-image" onError={() => setFailed(true)} />
      </button>
      {lightbox && <MediaLightbox open onClose={() => setLightbox(null)} name={name} url={lightbox.url} mime={lightbox.mime} />}
    </>
  );
  if (isFile) {
    if (blobUrl) return imageButton(blobUrl, "image/");
    if (failed) return <span className="cx-md-image-fallback"><span dir="auto">{alt || "Image"}</span><button type="button" onClick={() => void downloadFile()}>Download</button></span>;
    return <span role="status">{busy ? (alt || "Loading image…") : (alt || "")}</span>;
  }
  if (src && /^data:image\//i.test(src)) {
    if (failed) return <span dir="auto">{alt || "Image"}</span>;
    const mime = /^data:(image\/[a-zA-Z0-9.+-]+)/i.exec(src)?.[1] || "image/";
    return imageButton(src, mime);
  }
  if (!src || !/^https?:/i.test(src)) return <span dir="auto">{alt || ""}</span>;
  if (failed) return <span className="cx-md-image-fallback"><span dir="auto">{alt || "Image"}</span><a href={src} target="_blank" rel="noopener noreferrer">Open image</a></span>;
  return imageButton(src, "image/");
}

function FormattedAnswerContent({ text, onSend, decorate }: { text: string; onSend?: (text: string) => void; decorate?: (children: ReactNode) => ReactNode }) {
  return <div className="cx-formatted-answer">{splitVisualAnswer(text).map((part, i) => part.kind === "widget"
    ? <ClientOnly key={i}><Suspense fallback={<p role="status">Preparing visual…</p>}><VisualWidget html={part.content} onSend={onSend} /></Suspense></ClientOnly>
    : <ReactMarkdown key={i} remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: false }]]} rehypePlugins={[[rehypeKatex, { strict: "ignore", throwOnError: false }]]} urlTransform={(url) => (/^data:image\//i.test(url) ? url : defaultUrlTransform(url))} components={{
      a: ({ href, children }) => <ChatLink href={href}>{children}</ChatLink>,
      img: ({ src, alt }) => <MarkdownImage src={src} alt={alt} />,
      p: ({ children }) => <p>{decorate ? decorate(children) : children}</p>,
      li: ({ children }) => <li>{decorate ? decorate(children) : children}</li>,
      table: ({ children }) => <div className="cx-answer-table" role="region" aria-label="Answer table" tabIndex={0}><table>{children}</table></div>,
    }}>{normalizeMathDelimiters(part.content)}</ReactMarkdown>)}</div>;
}

// Streaming one reply must not re-parse the Markdown and math in older messages.
export const FormattedAnswer = memo(FormattedAnswerContent);