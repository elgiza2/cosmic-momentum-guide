import { describe, expect, it } from "vitest";
import { isGiftCode, normalizeGiftCode } from "./giftCards";

describe("gift-card codes", () => {
  it("normalizes case and whitespace without changing the code", () => {
    expect(normalizeGiftCode(" ceyo-ab12c-def34 \n")).toBe("CEYO-AB12C-DEF34");
  });
  it("accepts the exact CEYO-5-5 format", () => {
    expect(isGiftCode("ceyo-ab12c-def34")).toBe(true);
  });
  it("rejects incomplete, overlong and malformed codes", () => {
    expect(isGiftCode("CEYO-AB12-DEF34")).toBe(false);
    expect(isGiftCode("CEYO-AB12C-DEF345")).toBe(false);
    expect(isGiftCode("AB12C-DEF34")).toBe(false);
  });
});
