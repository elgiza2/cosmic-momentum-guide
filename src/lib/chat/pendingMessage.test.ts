import { expect, it } from "vitest";
import { isPendingMessageConfirmed } from "./pendingMessage";

it("reconciles the saved user message ID rather than repeated text or an agent event", () => {
  expect(isPendingMessageConfirmed([{ type: "user", id: "older" }], "drawing-message")).toBe(false);
  expect(isPendingMessageConfirmed([{ type: "agent", id: "drawing-message" }], "drawing-message")).toBe(false);
  expect(isPendingMessageConfirmed([{ type: "user", id: "event", messageId: "drawing-message" }], "drawing-message")).toBe(true);
  expect(isPendingMessageConfirmed([{ type: "user", id: "drawing-message" }], "drawing-message")).toBe(true);
});