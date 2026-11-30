import { Capacitor } from "@capacitor/core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Camera, Image as ImageIcon, Paperclip, Plus } from "lucide-react";
import { toast } from "sonner";
import { recentPhotosForSheet, recentPhotoToFile, rememberPhotos, type RecentPhoto } from "@/lib/chat/recentPhotos";
import "@/styles/composer-sheet.css";

/** The composer's + control: bottom sheet below 768px / native app, anchored popover menu on wider browsers. */
export function AttachMenu({ ar, disabled, onFiles, label, accept }: {
  ar: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  label?: string;
  accept?: string;
}) {
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<RecentPhoto[]>([]);
  const fileIn = useRef<HTMLInputElement>(null);
  const camIn = useRef<HTMLInputElement>(null);
  const mediaIn = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const desktop = useDesktopMenu();

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const picked = Array.from(list);
    onFiles(picked);
    void rememberPhotos(picked).then(setPhotos);
  };
  const pick = (input: React.RefObject<HTMLInputElement | null>) => { input.current?.click(); setOpen(false); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setOpen(false); btnRef.current?.focus(); return; }
      if (!desktop || !popRef.current) return;
      const items = Array.from(popRef.current.querySelectorAll<HTMLButtonElement>("button"));
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length; items[n]?.focus(); }
      else if (e.key === "Home") { e.preventDefault(); items[0]?.focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1]?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    if (desktop) requestAnimationFrame(() => popRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus());
    return () => document.removeEventListener("keydown", onKey);
  }, [open, desktop]);
  useEffect(() => {
    if (!open) return;
    // Listen only after the opening tap has fully finished, so that tap can never close it.
    const close = (e: Event) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (target instanceof Element && target.closest(".cx-attachment-backdrop")) return;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const timer = window.setTimeout(() => document.addEventListener("pointerdown", close, true), 0);
    return () => { window.clearTimeout(timer); document.removeEventListener("pointerdown", close, true); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void recentPhotosForSheet().then((rows) => { if (active) setPhotos(rows); }).catch(() => { if (active) setPhotos([]); });
    return () => { active = false; };
  }, [open]);

  const attachPhoto = async (photo: RecentPhoto) => {
    try { onFiles([await recentPhotoToFile(photo)]); setOpen(false); }
    catch { toast.error(ar ? "مش قادر يضيف الصورة دي" : "Could not attach that photo"); }
  };

  return (
    <div className="cx-plus-wrap" ref={wrapRef}>
      <input ref={fileIn} type="file" multiple hidden {...(accept ? { accept } : {})} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      <input ref={camIn} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      <input ref={mediaIn} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      <button ref={btnRef} type="button" className="cx-circle cx-plus-bare" aria-label={label || "More"} aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => setOpen((o) => !o)}><Plus size={18} /></button>
      {open && desktop && (
        <div ref={popRef} className="cx-plus-pop" role="menu" aria-label={ar ? "إرفاق" : "Attach"}>
          {photos.length > 0 && <div className="cx-pop-thumbs">{photos.slice(0, 6).map((p) => <button type="button" role="menuitem" key={p.id} aria-label={p.name} onClick={() => void attachPhoto(p)}><img src={p.dataUrl} alt="" /></button>)}</div>}
          <button type="button" role="menuitem" className="cx-pop-row" onClick={() => pick(mediaIn)}><i><ImageIcon size={16} /></i><span>{ar ? "رفع صورة" : "Upload photo"}</span></button>
          <button type="button" role="menuitem" className="cx-pop-row" onClick={() => pick(fileIn)}><i><Paperclip size={16} /></i><span>{ar ? "إضافة ملف" : "Add file"}</span></button>
          <button type="button" role="menuitem" className="cx-pop-row" onClick={() => pick(camIn)}><i><Camera size={16} /></i><span>{ar ? "الكاميرا أو لقطة" : "Take screenshot or photo"}</span></button>
        </div>
      )}
      {open && !desktop && createPortal(
        <div className="cx-sheet-backdrop cx-attachment-backdrop" onPointerDown={(event) => event.stopPropagation()} onClick={() => setOpen(false)}>
          <DragSheet onClose={() => setOpen(false)}>
            <span className="cx-sheet-grip" aria-hidden />
            <div className="cx-sheet-head"><strong>{ar ? "إجراءات" : "Actions"}</strong></div>
            <div className="cx-sheet-strip">
              <button type="button" className="cx-strip-tile" aria-label={ar ? "الكاميرا" : "Camera"} onClick={() => pick(camIn)}><Camera size={22} /><small>{ar ? "الكاميرا" : "Camera"}</small></button>
              {photos.map((p) => <button type="button" key={p.id} className="cx-strip-photo" aria-label={p.name} onClick={() => void attachPhoto(p)}><img src={p.dataUrl} alt="" /></button>)}
              {!Capacitor.isNativePlatform() && <button type="button" className="cx-strip-tile" aria-label={ar ? "المعرض" : "Gallery"} onClick={() => pick(mediaIn)}><ImageIcon size={22} /><small>{ar ? "المعرض" : "Gallery"}</small></button>}
            </div>
            <hr />
            <button type="button" className="cx-sheet-row" data-tone="file" onClick={() => pick(fileIn)}><i><Paperclip size={20} /></i><span><b>{ar ? "إضافة ملف" : "Add file"}</b><small>{ar ? "اقرأ أو لخّص مستند" : "Look up or summarize a document"}</small></span></button>
          </DragSheet>
        </div>, document.body,
      )}
    </div>
  );
}

const WIDE = "(min-width: 768px)";
function isDesktopNow() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(WIDE).matches && !Capacitor.isNativePlatform();
}

/** Starts from matchMedia(min-width: 768px) (not false) so the first click never flashes the mobile sheet on desktop. */
export function useDesktopMenu() {
  const [wide, setWide] = useState(isDesktopNow);
  useEffect(() => {
    const m = window.matchMedia(WIDE);
    const on = () => setWide(m.matches && !Capacitor.isNativePlatform());
    on(); m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

/** Bottom sheet that follows the finger: drag down to close, up to open taller. */
function DragSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{ y: number; t: number } | null>(null);
  const [dy, setDy] = useState(0);
  const [tall, setTall] = useState(false);
  const onDown = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest("button") || (ref.current && ref.current.scrollTop > 0)) return; start.current = { y: e.clientY, t: performance.now() }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => { if (start.current) setDy(e.clientY - start.current.y); };
  const onUp = () => {
    const s = start.current; start.current = null; if (!s) return;
    const fast = Math.abs(dy) / Math.max(1, performance.now() - s.t) > 0.6;
    if (dy > 110 || (fast && dy > 30)) { onClose(); return; }
    if (dy < -60 || (fast && dy < -20)) setTall(true);
    setDy(0);
  };
  return <div ref={ref} className="cx-sheet cx-drag-sheet" role="menu" data-tall={tall || undefined} data-dragging={start.current ? true : undefined}
    style={{ transform: dy > 0 ? `translateY(${dy}px)` : undefined, minHeight: dy < 0 ? `calc(var(--cx-sheet-h, 0px) + ${-dy}px)` : undefined }}
    onClick={(e) => e.stopPropagation()} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>{children}</div>;
}
