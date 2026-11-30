import { useEffect, useMemo, useReducer, useRef, useState, type PointerEvent } from "react";
import { Content } from "@radix-ui/react-dialog";
import { ArrowUp, Eraser, Loader2, Pencil, Redo2, Trash2, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { DRAWING_HEIGHT, DRAWING_WIDTH, drawingPath, drawingReducer, drawingToFile, emptyDrawing, type DrawingPoint, type DrawingStroke } from "@/lib/chat/drawing";
import "@/styles/drawing.css";

const inks = ["dark", "red", "blue", "green", "yellow"] as const;
type Ink = typeof inks[number];
const inkNames: Record<Ink, [string, string]> = { dark: ["Black", "أسود"], red: ["Red", "أحمر"], blue: ["Blue", "أزرق"], green: ["Green", "أخضر"], yellow: ["Yellow", "أصفر"] };

export default function DrawingCanvasModal({ ar, onClose, onAttach }: { ar: boolean; onClose: () => void; onAttach: (file: File) => void }) {
  const [history, dispatch] = useReducer(drawingReducer, emptyDrawing);
  const [ink, setInk] = useState<Ink>("dark");
  const [eraser, setEraser] = useState(false);
  const [size, setSize] = useState(12);
  const [active, setActive] = useState<DrawingStroke | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const surface = useRef<SVGSVGElement>(null);
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: DRAWING_WIDTH, height: DRAWING_HEIGHT });
  const paths = useMemo(() => history.strokes.map((stroke) => ({ d: drawingPath(stroke), color: stroke.eraser ? "var(--drawing-paper)" : stroke.color })), [history.strokes]);
  const current = useRef<DrawingStroke | null>(null);
  const pointer = useRef<number | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => {
    const element = area;
    if (!element) return;
    const resize = () => {
      const css = getComputedStyle(element);
      const width = element.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
      const height = element.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
      const scale = Math.max(0, Math.min(width / DRAWING_WIDTH, height / DRAWING_HEIGHT));
      setDimensions({ width: DRAWING_WIDTH * scale, height: DRAWING_HEIGHT * scale });
    };
    resize();
    const observer = new ResizeObserver(resize); observer.observe(element);
    return () => observer.disconnect();
  }, [area]);

  const point = (event: { clientX: number; clientY: number; pressure: number }): DrawingPoint => {
    const rect = surface.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return [0, 0, 0.5];
    return [Math.max(0, Math.min(DRAWING_WIDTH, (event.clientX - rect.left) * DRAWING_WIDTH / rect.width)), Math.max(0, Math.min(DRAWING_HEIGHT, (event.clientY - rect.top) * DRAWING_HEIGHT / rect.height)), event.pressure || 0.5];
  };
  const begin = (event: PointerEvent<SVGSVGElement>) => {
    if (exporting || pointer.current !== null || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = event.pointerId;
    const tokens = getComputedStyle(event.currentTarget);
    current.current = { points: [point(event)], size: eraser ? size * 3 : size, eraser, color: tokens.getPropertyValue(`--drawing-ink-${ink}`).trim() };
    setActive({ ...current.current });
    setError("");
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerId !== pointer.current || !current.current) return;
    const events = event.nativeEvent.getCoalescedEvents?.() || [];
    current.current.points.push(...(events.length ? events : [event.nativeEvent]).map(point));
    if (!frame.current) frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      setActive(current.current ? { ...current.current, points: [...current.current.points] } : null);
    });
  };
  const finish = (event: PointerEvent<SVGSVGElement>, cancelled = false) => {
    if (event.pointerId !== pointer.current) return;
    cancelAnimationFrame(frame.current); frame.current = 0;
    if (current.current && !cancelled) dispatch({ type: "stroke", stroke: { ...current.current, points: [...current.current.points, point(event)] } });
    current.current = null; pointer.current = null; setActive(null);
  };
  const attach = async () => {
    if (!surface.current || exporting || active || !history.strokes.some((stroke) => !stroke.eraser)) return;
    setExporting(true); setError("");
    try {
      const paper = getComputedStyle(surface.current).getPropertyValue("--drawing-paper").trim();
      onAttach(await drawingToFile(history.strokes, paper));
      onClose();
    } catch {
      setError(ar ? "الرسمة ماتحفظتش، جرّب تاني" : "Could not save drawing. Please try again.");
      setExporting(false);
    }
  };
  const label = (en: string, arabic: string) => ar ? arabic : en;
  const busy = Boolean(active) || exporting;

  return <Dialog open onOpenChange={(open) => { if (!open && !exporting) onClose(); }}>
    <DialogPortal>
      <DialogOverlay className="drawing-overlay" />
      <Content aria-describedby={undefined} className="drawing-dialog" dir={ar ? "rtl" : "ltr"} onInteractOutside={(event) => event.preventDefault()}>
        <header className="drawing-header">
          <DialogTitle className="tracking-normal">{label("Drawing", "الرسم")}</DialogTitle>
          <DialogClose asChild><Button variant="ghost" size="icon" aria-label={label("Close drawing", "إغلاق الرسم")} title={label("Close drawing", "إغلاق الرسم")} disabled={exporting}><X /></Button></DialogClose>
        </header>
        <div className="drawing-toolbar">
          <div className="drawing-tools" role="group" aria-label={label("Tools", "الأدوات")}>
            <Button variant={eraser ? "ghost" : "secondary"} size="icon" title={label("Brush", "القلم")} aria-label={label("Brush", "القلم")} aria-pressed={!eraser} disabled={busy} onClick={() => setEraser(false)}><Pencil /></Button>
            <Button variant={eraser ? "secondary" : "ghost"} size="icon" title={label("Eraser", "الممحاة")} aria-label={label("Eraser", "الممحاة")} aria-pressed={eraser} disabled={busy} onClick={() => setEraser(true)}><Eraser /></Button>
          </div>
          <div className="drawing-colors" role="group" aria-label={label("Ink color", "لون القلم")}>
            {inks.map((color) => <Button key={color} variant="ghost" size="icon" className="drawing-swatch" data-ink={color} title={inkNames[color][ar ? 1 : 0]} aria-label={inkNames[color][ar ? 1 : 0]} aria-pressed={ink === color && !eraser} disabled={busy} onClick={() => { setInk(color); setEraser(false); }}><span aria-hidden /></Button>)}
          </div>
          <label className="drawing-size"><Pencil size={16} aria-hidden /><input type="range" min="3" max="36" step="1" value={size} aria-label={label("Brush size", "حجم القلم")} disabled={busy} onChange={(event) => setSize(Number(event.target.value))} /><output>{size}</output></label>
          <div className="drawing-tools" role="group" aria-label={label("History", "التعديلات")}>
            <Button variant="ghost" size="icon" title={label("Undo", "تراجع")} aria-label={label("Undo", "تراجع")} disabled={busy || !history.past.length} onClick={() => dispatch({ type: "undo" })}><Undo2 /></Button>
            <Button variant="ghost" size="icon" title={label("Redo", "إعادة")} aria-label={label("Redo", "إعادة")} disabled={busy || !history.future.length} onClick={() => dispatch({ type: "redo" })}><Redo2 /></Button>
            <Button variant="ghost" size="icon" title={label("Clear drawing", "مسح اللوحة")} aria-label={label("Clear drawing", "مسح اللوحة")} disabled={busy || !history.strokes.length} onClick={() => dispatch({ type: "clear" })}><Trash2 /></Button>
          </div>
        </div>
        <div ref={setArea} className="drawing-workspace">
          <svg ref={surface} style={{ width: dimensions.width, height: dimensions.height }} className="drawing-surface" data-eraser={eraser} viewBox={`0 0 ${DRAWING_WIDTH} ${DRAWING_HEIGHT}`} role="img" aria-label={label("Drawing canvas", "لوحة الرسم")} onPointerDown={begin} onPointerMove={move} onPointerUp={(event) => finish(event)} onPointerCancel={(event) => finish(event, true)} onLostPointerCapture={(event) => finish(event, true)}>
            {paths.map((path, index) => <path key={index} d={path.d} fill={path.color} />)}
            {active && <path d={drawingPath(active)} fill={active.eraser ? "var(--drawing-paper)" : active.color} />}
          </svg>
        </div>
        <footer className="drawing-footer">
          {error && <span role="alert" className="text-destructive text-sm">{error}</span>}
          <Button variant="neutral" disabled={busy || !history.strokes.some((stroke) => !stroke.eraser)} onClick={() => void attach()}>{exporting ? <Loader2 className="animate-spin" /> : <ArrowUp />}{label("Attach drawing", "إرفاق الرسمة")}</Button>
        </footer>
      </Content>
    </DialogPortal>
  </Dialog>;
}