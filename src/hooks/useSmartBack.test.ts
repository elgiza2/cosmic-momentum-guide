import { beforeEach, describe, expect, it, vi } from "vitest";
import { backToPrevious } from "./useSmartBack";

describe("backToPrevious", () => {
  beforeEach(() => { sessionStorage.clear(); vi.restoreAllMocks(); });
  it("returns to the actual previous in-app page when history exists", () => {
    sessionStorage.setItem("megsy:nav-depth", "2");
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const fallback = vi.fn();
    backToPrevious(fallback);
    expect(back).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("megsy:nav-depth")).toBe("1");
  });
  it("uses the safe fallback when there is no in-app history", () => {
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const fallback = vi.fn();
    backToPrevious(fallback);
    expect(fallback).toHaveBeenCalledTimes(1);
    expect(back).not.toHaveBeenCalled();
  });
});
