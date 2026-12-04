import { describe, expect, it } from "vitest";
import { ReportSignInRequired, reportPayload } from "./contentReports";

describe("reportPayload", () => {
  it("requires a known reason", () => {
    expect(() => reportPayload({}, "", "", "user-1")).toThrow("Reason required");
    expect(() => reportPayload({}, "spam", "", "user-1")).toThrow("Reason required");
  });
  it("requires a signed-in user", () => {
    expect(() => reportPayload({}, "other", "", "")).toThrow(ReportSignInRequired);
  });
  it("builds the stored row with trimmed details and a 500 char excerpt", () => {
    const row = reportPayload({ messageId: "m1", botId: "b1", sessionId: "s1", contentType: "image", excerpt: "x".repeat(900) }, "offensive", "  bad  ", "user-1");
    expect(row).toMatchObject({ user_id: "user-1", message_id: "m1", bot_id: "b1", session_id: "s1", content_type: "image", reason: "offensive", details: "bad" });
    expect(row.content_excerpt).toHaveLength(500);
  });
  it("defaults to a message and rejects long details", () => {
    expect(reportPayload({}, "other", "", "u").content_type).toBe("message");
    expect(() => reportPayload({}, "other", "d".repeat(1001), "u")).toThrow();
  });
});
