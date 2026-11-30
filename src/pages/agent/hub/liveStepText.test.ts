import { describe, expect, it } from "vitest";
import { liveStepText } from "./HubChat";

describe("liveStepText", () => {
  it("says exactly what is being searched", () => expect(liveStepText("Searched for “cheap flights”", false)).toBe("Searching for “cheap flights”"));
  it("says which site is open, in Arabic", () => expect(liveStepText("فتح amazon.com", true)).toBe("بفتح amazon.com"));
  it("falls back when the label is generic", () => expect(liveStepText("Used something", false)).toBe(""));
});
