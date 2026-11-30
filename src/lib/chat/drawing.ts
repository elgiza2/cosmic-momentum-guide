import { getStroke } from "perfect-freehand";

export const DRAWING_WIDTH = 1200;
export const DRAWING_HEIGHT = 900;
export type DrawingPoint = [number, number, number];
export type DrawingStroke = { points: DrawingPoint[]; size: number; color: string; eraser: boolean };
export type DrawingHistory = { strokes: DrawingStroke[]; past: DrawingStroke[][]; future: DrawingStroke[][] };
export const emptyDrawing: DrawingHistory = { strokes: [], past: [], future: [] };
export type DrawingAction = { type: "stroke"; stroke: DrawingStroke } | { type: "undo" | "redo" | "clear" };

export function drawingReducer(state: DrawingHistory, action: DrawingAction): DrawingHistory {
  if (action.type === "undo") {
    const previous = state.past.at(-1);
    return previous ? { strokes: previous, past: state.past.slice(0, -1), future: [state.strokes, ...state.future] } : state;
  }
  if (action.type === "redo") {
    const next = state.future[0];
    return next ? { strokes: next, past: [...state.past, state.strokes].slice(-60), future: state.future.slice(1) } : state;
  }
  if (action.type === "clear" && !state.strokes.length) return state;
  if (action.type === "stroke" && !action.stroke.points.length) return state;
  return {
    strokes: action.type === "stroke" ? [...state.strokes, action.stroke] : [],
    past: [...state.past, state.strokes].slice(-60), future: [],
  };
}

export function drawingPath(stroke: DrawingStroke): string {
  const outline = getStroke(stroke.points, { size: stroke.size, thinning: 0.3, smoothing: 0.6, streamline: 0.5, simulatePressure: true, last: true });
  const first = outline[0];
  if (!first) return "";
  return `M${first.join(",")} ${outline.slice(1).map((point) => `L${point.join(",")}`).join(" ")} Z`;
}

/** Device-only PNG export; no private upload or external service involved. */
export async function drawingToFile(strokes: DrawingStroke[], paper: string): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = DRAWING_WIDTH; canvas.height = DRAWING_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Drawing export unavailable");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const stroke of strokes) {
    ctx.fillStyle = stroke.eraser ? paper : stroke.color;
    ctx.fill(new Path2D(drawingPath(stroke)));
  }
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Drawing export failed")), "image/png"));
  return new File([blob], `drawing-${Date.now()}.png`, { type: "image/png" });
}