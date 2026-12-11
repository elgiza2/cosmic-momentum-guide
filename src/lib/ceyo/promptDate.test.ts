import { describe, expect, it } from "vitest";
import { agentPrompt, todayInTimeZone, validPromptTimeZone } from "./prompt";

/**
 * Regression tests for the agent-date bug: the agent told users "today" was
 * December 10 when it was December 11 in Cairo. Root cause: the system prompt
 * used the server's UTC date (new Date().toISOString()), and at 01:00 EET the
 * UTC clock is still 23:00 the previous day. The prompt now uses the user's
 * time zone, sent with every chat request.
 */

describe("validPromptTimeZone", () => {
  it("passes through a valid IANA zone", () => {
    expect(validPromptTimeZone("Africa/Cairo")).toBe("Africa/Cairo");
    expect(validPromptTimeZone("America/New_York")).toBe("America/New_York");
    expect(validPromptTimeZone("Asia/Tokyo")).toBe("Asia/Tokyo");
    expect(validPromptTimeZone("UTC")).toBe("UTC");
  });
  it("falls back to UTC for an invalid zone", () => {
    expect(validPromptTimeZone("Not/AZone")).toBe("UTC");
    expect(validPromptTimeZone("Cairo")).toBe("UTC");
    expect(validPromptTimeZone("GMT+99")).toBe("UTC");
  });
  it("falls back to UTC for missing or empty zones", () => {
    expect(validPromptTimeZone(undefined)).toBe("UTC");
    expect(validPromptTimeZone(null)).toBe("UTC");
    expect(validPromptTimeZone("")).toBe("UTC");
  });
});

describe("todayInTimeZone", () => {
  // 2026-12-11 01:00 in Cairo (UTC+2) == 2026-12-10 23:00 UTC.
  // This is the exact moment the bug bit: UTC says Dec 10, Cairo says Dec 11.
  const earlyCairo = new Date("2026-12-11T01:00:00+02:00");
  // 2026-12-11 00:30 in Cairo == 2026-12-10 22:30 UTC.
  const halfPastMidnightCairo = new Date("2026-12-11T00:30:00+02:00");
  // 2026-12-11 03:00 in Cairo == 2026-12-11 01:00 UTC (both agree it is Dec 11).
  const threeAmCairo = new Date("2026-12-11T03:00:00+02:00");

  it("returns the Cairo date (Dec 11) at 01:00 EET when UTC still says Dec 10", () => {
    expect(todayInTimeZone("Africa/Cairo", earlyCairo)).toBe("2026-12-11");
  });
  it("returns the UTC date (Dec 10) at the same instant when asked for UTC", () => {
    expect(todayInTimeZone("UTC", earlyCairo)).toBe("2026-12-10");
  });
  it("returns the Cairo date at 00:30 EET, half an hour after midnight", () => {
    expect(todayInTimeZone("Africa/Cairo", halfPastMidnightCairo)).toBe("2026-12-11");
  });
  it("returns the UTC date at 00:30 EET when asked for UTC", () => {
    expect(todayInTimeZone("UTC", halfPastMidnightCairo)).toBe("2026-12-10");
  });
  it("agrees on Dec 11 once UTC has also passed midnight", () => {
    expect(todayInTimeZone("Africa/Cairo", threeAmCairo)).toBe("2026-12-11");
    expect(todayInTimeZone("UTC", threeAmCairo)).toBe("2026-12-11");
  });
  it("returns the New York date (Dec 10) at 01:00 Cairo time", () => {
    // 01:00 Cairo (UTC+2) == 18:00 Dec 10 in New York (UTC-5).
    expect(todayInTimeZone("America/New_York", earlyCairo)).toBe("2026-12-10");
  });
  it("returns the Tokyo date (Dec 11) at 01:00 Cairo time", () => {
    // 01:00 Cairo (UTC+2) == 08:00 Dec 11 in Tokyo (UTC+9).
    expect(todayInTimeZone("Asia/Tokyo", earlyCairo)).toBe("2026-12-11");
  });
  it("returns the Sydney date (Dec 11) at 01:00 Cairo time", () => {
    // 01:00 Cairo == 10:00 Dec 11 in Sydney (UTC+11 in December).
    expect(todayInTimeZone("Australia/Sydney", earlyCairo)).toBe("2026-12-11");
  });
  it("returns the London date (Dec 10) at 01:00 Cairo time", () => {
    // 01:00 Cairo == 23:00 Dec 10 in London (UTC+0 in December).
    expect(todayInTimeZone("Europe/London", earlyCairo)).toBe("2026-12-10");
  });
  it("returns the Dubai date (Dec 11) at 01:00 Cairo time", () => {
    // 01:00 Cairo == 03:00 Dec 11 in Dubai (UTC+4).
    expect(todayInTimeZone("Asia/Dubai", earlyCairo)).toBe("2026-12-11");
  });
  it("returns the Los Angeles date (Dec 10) at 01:00 Cairo time", () => {
    // 01:00 Cairo == 15:00 Dec 10 in Los Angeles (UTC-8).
    expect(todayInTimeZone("America/Los_Angeles", earlyCairo)).toBe("2026-12-10");
  });
  it("handles the exact midnight boundary in the user's zone", () => {
    // 2026-12-11 00:00:00 Cairo == 2026-12-10 22:00 UTC.
    const midnight = new Date("2026-12-11T00:00:00+02:00");
    expect(todayInTimeZone("Africa/Cairo", midnight)).toBe("2026-12-11");
    expect(todayInTimeZone("UTC", midnight)).toBe("2026-12-10");
  });
  it("handles one second before midnight in the user's zone", () => {
    // 2026-12-10 23:59:59 Cairo == 2026-12-10 21:59:59 UTC.
    const before = new Date("2026-12-10T23:59:59+02:00");
    expect(todayInTimeZone("Africa/Cairo", before)).toBe("2026-12-10");
    expect(todayInTimeZone("UTC", before)).toBe("2026-12-10");
  });
  it("handles New Year rollover across zones", () => {
    // 2027-01-01 00:30 Cairo == 2026-12-31 22:30 UTC.
    const newYear = new Date("2027-01-01T00:30:00+02:00");
    expect(todayInTimeZone("Africa/Cairo", newYear)).toBe("2027-01-01");
    expect(todayInTimeZone("UTC", newYear)).toBe("2026-12-31");
    expect(todayInTimeZone("America/New_York", newYear)).toBe("2026-12-31");
    expect(todayInTimeZone("Asia/Tokyo", newYear)).toBe("2027-01-01");
  });
  it("handles a leap-day date", () => {
    // 2028-02-29 01:00 Cairo == 2028-02-28 23:00 UTC.
    const leap = new Date("2028-02-29T01:00:00+02:00");
    expect(todayInTimeZone("Africa/Cairo", leap)).toBe("2028-02-29");
    expect(todayInTimeZone("UTC", leap)).toBe("2028-02-28");
  });
  it("handles DST: New York in July is UTC-4, in December UTC-5", () => {
    const july = new Date("2026-07-11T03:00:00Z"); // 23:00 Jul 10 in New York (EDT).
    expect(todayInTimeZone("America/New_York", july)).toBe("2026-07-10");
    expect(todayInTimeZone("UTC", july)).toBe("2026-07-11");
    const december = new Date("2026-12-11T03:00:00Z"); // 22:00 Dec 10 in New York (EST).
    expect(todayInTimeZone("America/New_York", december)).toBe("2026-12-10");
    expect(todayInTimeZone("UTC", december)).toBe("2026-12-11");
  });
  it("handles DST: London in July is UTC+1, in December UTC+0", () => {
    const july = new Date("2026-07-11T00:30:00Z"); // 01:30 Jul 11 in London (BST).
    expect(todayInTimeZone("Europe/London", july)).toBe("2026-07-11");
    const december = new Date("2026-12-11T00:30:00Z"); // 00:30 Dec 11 in London (GMT).
    expect(todayInTimeZone("Europe/London", december)).toBe("2026-12-11");
    expect(todayInTimeZone("Africa/Cairo", december)).toBe("2026-12-11");
  });
  it("falls back to UTC for an invalid zone", () => {
    expect(todayInTimeZone("Not/AZone", earlyCairo)).toBe("2026-12-10");
    expect(todayInTimeZone("Cairo", earlyCairo)).toBe("2026-12-10");
  });
  it("falls back to UTC when no zone is given", () => {
    expect(todayInTimeZone(undefined, earlyCairo)).toBe("2026-12-10");
    expect(todayInTimeZone(null, earlyCairo)).toBe("2026-12-10");
    expect(todayInTimeZone("", earlyCairo)).toBe("2026-12-10");
  });
  it("returns a YYYY-MM-DD string", () => {
    expect(todayInTimeZone("Africa/Cairo", earlyCairo)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(todayInTimeZone("UTC", earlyCairo)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("defaults to the current date when no instant is given", () => {
    const today = todayInTimeZone("Africa/Cairo");
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // It must be a real calendar date (month 01-12, day 01-31).
    const [y, m, d] = today.split("-").map(Number);
    expect(y).toBeGreaterThanOrEqual(2026);
    expect(m).toBeGreaterThanOrEqual(1);
    expect(m).toBeLessThanOrEqual(12);
    expect(d).toBeGreaterThanOrEqual(1);
    expect(d).toBeLessThanOrEqual(31);
  });
  it("gives the same date for the same instant in zones that share an offset", () => {
    // Cairo (UTC+2) and Johannesburg (UTC+2) agree.
    expect(todayInTimeZone("Africa/Cairo", earlyCairo)).toBe(todayInTimeZone("Africa/Johannesburg", earlyCairo));
    // Cairo and Athens (UTC+2 in December) agree.
    expect(todayInTimeZone("Africa/Cairo", earlyCairo)).toBe(todayInTimeZone("Europe/Athens", earlyCairo));
  });
  it("distinguishes zones that differ by an hour at the same instant", () => {
    // At 01:00 Cairo, Berlin (UTC+1) is 00:00 Dec 11 — still Dec 11, but Paris is the same.
    // Use a sharper case: 00:30 Cairo == 23:30 Dec 10 in Berlin (UTC+1).
    const t = new Date("2026-12-11T00:30:00+02:00");
    expect(todayInTimeZone("Africa/Cairo", t)).toBe("2026-12-11");
    expect(todayInTimeZone("Europe/Berlin", t)).toBe("2026-12-10");
  });
  it("matches the 'a week ago' arithmetic the agent got wrong", () => {
    // The agent called Dec 3 "a week ago" when today was Dec 11 (a week ago is Dec 4).
    // Verify the helper itself is right so the prompt gives the model the correct today.
    const today = todayInTimeZone("Africa/Cairo", new Date("2026-12-11T01:00:00+02:00"));
    expect(today).toBe("2026-12-11");
    const weekAgo = new Date("2026-12-11T01:00:00+02:00");
    weekAgo.setDate(weekAgo.getDate() - 7);
    expect(todayInTimeZone("Africa/Cairo", weekAgo)).toBe("2026-12-04");
  });
});

describe("agentPrompt date line", () => {
  it("states the Cairo date and zone when the user is in Cairo", () => {
    const prompt = agentPrompt("My friend", "", false, "Africa/Cairo");
    expect(prompt).toContain("Today (Africa/Cairo):");
    // The date in the prompt must be a real YYYY-MM-DD date.
    expect(prompt).toMatch(/Today \(Africa\/Cairo\): \d{4}-\d{2}-\d{2}\./);
  });
  it("states the UTC date and zone when no zone is given", () => {
    const prompt = agentPrompt("My friend", "");
    expect(prompt).toContain("Today (UTC):");
    expect(prompt).toMatch(/Today \(UTC\): \d{4}-\d{2}-\d{2}\./);
  });
  it("falls back to UTC for an invalid zone", () => {
    const prompt = agentPrompt("My friend", "", false, "Not/AZone");
    expect(prompt).toContain("Today (UTC):");
    expect(prompt).not.toContain("Not/AZone");
  });
  it("never says 'Today (UTC)' when a real zone is given", () => {
    const prompt = agentPrompt("My friend", "", false, "Asia/Tokyo");
    expect(prompt).toContain("Today (Asia/Tokyo):");
    expect(prompt).not.toContain("Today (UTC):");
  });
  it("keeps the agent name and instructions in the prompt", () => {
    const prompt = agentPrompt("My friend", "Be helpful.", true, "Africa/Cairo");
    expect(prompt).toContain("My friend");
    expect(prompt).toContain("Be helpful.");
    expect(prompt).toContain("Today (Africa/Cairo):");
  });
  it("keeps the primary-coordinator line when primary is true", () => {
    const prompt = agentPrompt("Leader", "", true, "Africa/Cairo");
    expect(prompt).toContain("primary coordinator");
  });
  it("does not include the primary-coordinator line when primary is false", () => {
    const prompt = agentPrompt("Helper", "", false, "Africa/Cairo");
    expect(prompt).not.toContain("primary coordinator");
  });
});
