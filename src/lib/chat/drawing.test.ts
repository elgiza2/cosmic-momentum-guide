import { describe, expect, it } from "vitest";
import { drawingPath, drawingReducer, emptyDrawing, type DrawingStroke } from "./drawing";

const stroke: DrawingStroke = { points: [[80, 80, 0.5], [180, 150, 0.5]], size: 12, color: "ink", eraser: false };
describe("chat drawing history", () => {
  it("undo removes the latest stroke and redo restores it", () => {
    const drawn = drawingReducer(emptyDrawing, { type: "stroke", stroke });
    const undone = drawingReducer(drawn, { type: "undo" });
    expect(undone.strokes).toEqual([]);
    expect(drawingReducer(undone, { type: "redo" }).strokes).toEqual([stroke]);
  });
  it("clear can be undone without losing the drawing", () => {
    const drawn = drawingReducer(emptyDrawing, { type: "stroke", stroke });
    const cleared = drawingReducer(drawn, { type: "clear" });
    expect(cleared.strokes).toEqual([]);
    expect(drawingReducer(cleared, { type: "undo" }).strokes).toEqual([stroke]);
  });
  it("eraser strokes preserve their operation and width for PNG export", () => {
    const eraser = { ...stroke, eraser: true, size: 36 };
    expect(drawingReducer(emptyDrawing, { type: "stroke", stroke: eraser }).strokes).toEqual([eraser]);
  });
  it("a new stroke after undo invalidates redo", () => {
    const undone = drawingReducer(drawingReducer(emptyDrawing, { type: "stroke", stroke }), { type: "undo" });
    expect(drawingReducer(undone, { type: "stroke", stroke }).future).toEqual([]);
  });
  it("brush size affects geometry and a single tap produces visible ink", () => {
    expect(drawingPath(stroke)).not.toEqual(drawingPath({ ...stroke, size: 36 }));
    expect(drawingPath({ ...stroke, points: [[80, 80, 0.5]] })).toMatch(/^M.+Z$/);
  });
});