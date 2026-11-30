import { describe, it, expect } from "vitest";
import { threadLanguage } from "./transcript";
const u = (content: string, internal = false) => ({ id: content, type: "user.message", content: [{ type: "text", text: content }], internal }) as never;
describe("threadLanguage", () => {
  it("follows the latest user message, not the UI locale", () => {
    expect(threadLanguage([u("مرحبا"), u("Plan a trip to Rome")], "ar")).toBe("en");
    expect(threadLanguage([u("hi"), u("عايز رحلة")], "en")).toBe("ar");
    expect(threadLanguage([], "ar")).toBe("ar");
  });
});
