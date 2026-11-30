import { beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ rpc: vi.fn(), getUser: vi.fn(), signOut: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: api.rpc, auth: { getUser: api.getUser, signOut: api.signOut } } }));
import { listDeviceSessions, revokeOtherDeviceSessions } from "./deviceSessions";

beforeEach(() => vi.resetAllMocks());
describe("real device sessions", () => {
  it("reads backend sessions rather than inventing the current device", async () => {
    api.rpc.mockResolvedValue({ data: [], error: null });
    expect(await listDeviceSessions()).toEqual([]);
    expect(api.rpc).toHaveBeenCalledWith("my_device_sessions");
  });
  it("revokes only other sessions, preserving the current device", async () => {
    api.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
    api.signOut.mockResolvedValue({ error: null });
    await revokeOtherDeviceSessions();
    expect(api.signOut).toHaveBeenCalledWith({ scope: "others" });
  });
  it("does not revoke sessions without a verified signed-in user", async () => {
    api.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(revokeOtherDeviceSessions()).rejects.toThrow("Please sign in again");
    expect(api.signOut).not.toHaveBeenCalled();
  });
  it("does not report success when revocation fails", async () => {
    api.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
    api.signOut.mockResolvedValue({ error: new Error("Network unavailable") });
    await expect(revokeOtherDeviceSessions()).rejects.toThrow("Network unavailable");
  });
});