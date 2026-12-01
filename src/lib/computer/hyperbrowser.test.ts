import { describe, expect, it, vi } from "vitest";
import { hyperbrowser, HyperbrowserRejected, hyperbrowserCanFallback, hyperbrowserConnectUrl } from "./hyperbrowser.server";

describe("Hyperbrowser saved sign-ins", () => {
  it("reuses the supplied profile and persists updated login state", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ id: "session-1", wsEndpoint: "wss://browser.example/cdp", liveUrl: "https://browser.example/live" })));
    const session = await hyperbrowser("fixture", request).open("profile-owner-bot");
    expect(new URL(session.wsEndpoint).searchParams.get("keepAlive")).toBe("true");
    expect(session.liveUrl).toBe("https://browser.example/live");
    expect(JSON.parse(String(request.mock.calls[0]?.[1]?.body))).toMatchObject({ profile: { id: "profile-owner-bot", persistChanges: true }, timeoutMinutes: 10, useProxy: false, solveCaptchas: false, viewOnlyLiveView: false });
  });
  it("normalizes saved connection URLs without losing provider parameters", () => {
    const url = new URL(hyperbrowserConnectUrl("wss://browser.example/cdp?token=fixture&keepAlive=false"));
    expect(url.searchParams.get("keepAlive")).toBe("true");
    expect(url.searchParams.getAll("keepAlive")).toEqual(["true"]);
    expect(url.searchParams.get("token")).toBe("fixture");
    expect(hyperbrowserConnectUrl(url.toString())).toBe(url.toString());
  });
  it("rejects insecure controller connections", () => {
    expect(() => hyperbrowserConnectUrl("https://browser.example/cdp")).toThrow("invalid connection");
  });
  it("saves separate profile identifiers and stops sessions through the official API", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('{"id":"profile-1"}')).mockResolvedValueOnce(new Response('{}'));
    const provider = hyperbrowser("fixture", request);
    expect(await provider.createProfile()).toBe("profile-1");
    await provider.stop("session-1");
    expect(request.mock.calls[1]).toEqual(["https://api.hyperbrowser.ai/api/session/session-1/stop", expect.objectContaining({ method: "PUT" })]);
  });
  it("only falls back on confirmed provider rejections", () => {
    expect(hyperbrowserCanFallback(new HyperbrowserRejected(402))).toBe(true);
    expect(hyperbrowserCanFallback(new DOMException("timeout", "TimeoutError"))).toBe(false);
  });
  it("cleans up an incomplete session without exposing its response", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('{"id":"session-1","token":"private"}')).mockResolvedValueOnce(new Response('{}'));
    await expect(hyperbrowser("fixture", request).open("profile-1")).rejects.toThrow("Hyperbrowser returned an incomplete session");
    expect(request).toHaveBeenCalledTimes(2);
  });
});