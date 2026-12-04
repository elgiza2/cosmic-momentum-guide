import { describe, expect, it } from "vitest";
import { INTERRUPTED_REPLY, isInterruptedReply } from "./interruptedReply";

describe("isInterruptedReply", () => {
  it("detects the system interruption notice", () => {
    expect(isInterruptedReply(INTERRUPTED_REPLY)).toBe(true);
    expect(isInterruptedReply(`  ${INTERRUPTED_REPLY}  `)).toBe(true);
    expect(isInterruptedReply("The reply was interrupted.")).toBe(true);
  });

  it("leaves ordinary assistant text alone", () => {
    expect(isInterruptedReply("Hello, how can I help?")).toBe(false);
    expect(isInterruptedReply("")).toBe(false);
    expect(isInterruptedReply(undefined)).toBe(false);
  });
});
