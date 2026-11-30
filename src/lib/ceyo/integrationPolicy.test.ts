import { describe, expect, it } from "vitest";
import { isReadOnlyAction } from "./integrationPolicy";

describe("isReadOnlyAction", () => {
  it("lets reads run without approval", () => {
    expect(isReadOnlyAction("GMAIL_FETCH_EMAILS")).toBe(true);
    expect(isReadOnlyAction("GMAIL_LIST_THREADS")).toBe(true);
    expect(isReadOnlyAction("GOOGLESHEETS_GET_SPREADSHEET_INFO")).toBe(true);
  });
  it("keeps approval for sends, changes and deletes", () => {
    expect(isReadOnlyAction("GMAIL_SEND_EMAIL")).toBe(false);
    expect(isReadOnlyAction("GMAIL_CREATE_EMAIL_DRAFT")).toBe(false);
    expect(isReadOnlyAction("GMAIL_FETCH_AND_DELETE")).toBe(false);
    expect(isReadOnlyAction("SLACK_POST_MESSAGE")).toBe(false);
  });
});
