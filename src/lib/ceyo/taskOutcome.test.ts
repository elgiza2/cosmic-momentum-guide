import { describe, expect, it } from "vitest";
import { hasInteractiveHandoff, isInteractiveHandoff, needsBrowserLogin } from "./taskOutcome";
describe("human browser verification", () => {
  it("does not report an unfinished login handoff as task completion", () => {
    expect(needsBrowserLogin([{ type: "agent.tool_result", part: { tool_name: "browser", status: "ok", result: JSON.stringify({ type: "ceyo.browser_login" }) } }])).toBe(true);
  });
  it("does not confuse a failed login attempt with a successful handoff", () => {
    expect(needsBrowserLogin([{ type: "agent.tool_result", part: { tool_name: "browser", status: "error", result: "Unavailable" } }])).toBe(false);
  });
  it("accepts the actual browser widget as a valid text-free turn", () => {
    const events = [{ type: "agent.tool_result", part: { tool_name: "browser", status: "ok", result: JSON.stringify({ type: "ceyo.widget", widget: "browser_handoff", handoff: "ceyo.browser_login" }) } }];
    expect(hasInteractiveHandoff(events)).toBe(true);
    expect(needsBrowserLogin(events)).toBe(true);
  });
  it("recognizes legacy browser widgets without a handoff field", () => {
    expect(isInteractiveHandoff("browser", "ok", JSON.stringify({ type: "ceyo.widget", widget: "browser_handoff" }))).toBe(true);
  });
  it("does not accept malformed, empty or ordinary browser results", () => {
    for (const result of ["", "{", "null", "[]", '{"url":"https://accounts.google.com"}']) {
      expect(isInteractiveHandoff("browser", "ok", result)).toBe(false);
    }
    expect(hasInteractiveHandoff([])).toBe(false);
    expect(hasInteractiveHandoff([{ type: "agent.tool_result", part: null }])).toBe(false);
  });
  it("preserves real failures and continues executed integration actions", () => {
    expect(isInteractiveHandoff("ask_user", "error", "Unavailable")).toBe(false);
    expect(isInteractiveHandoff("request_integration_action", "ok", '{"executed": true}')).toBe(false);
    expect(isInteractiveHandoff("request_integration_action", "ok", '{"approval": "pending"}')).toBe(true);
    expect(isInteractiveHandoff("connect_app", "ok", "{}")).toBe(true);
  });
});