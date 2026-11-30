const KEY = "ceyo-pending-group-invite";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GROUP_USERNAME = /^[a-z0-9_]{3,20}$/;
type PendingGroup = { token?: string; username?: string; until?: number };

function readPending(): PendingGroup | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) || "null") as PendingGroup | null;
    return value && typeof value.until === "number" && value.until > Date.now() ? value : null;
  } catch { return null; }
}

export function captureGroupInvite() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const token = params.get("groupInvite");
  const pathMatch = /^\/g\/([a-z0-9_]{3,20})$/.exec(window.location.pathname);
  const username = (pathMatch?.[1] || params.get("group") || "").toLowerCase();
  if ((!token || !UUID.test(token)) && !GROUP_USERNAME.test(username)) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ token: token && UUID.test(token) ? token : undefined, username: GROUP_USERNAME.test(username) ? username : undefined, until: Date.now() + 3600000 }));
  } catch { /* blocked storage */ }
}
export function pendingGroupInvite(): string | null {
  const value = readPending();
  return value?.token && UUID.test(value.token) ? value.token : null;
}
export function pendingGroupUsername(): string | null {
  const value = readPending();
  return value?.username && GROUP_USERNAME.test(value.username) ? value.username : null;
}
export function clearGroupInvite() {
  try { sessionStorage.removeItem(KEY); } catch { /* blocked storage */ }
  const url = new URL(window.location.href);
  url.searchParams.delete("groupInvite");
  url.searchParams.delete("group");
  if (/^\/g\//.test(url.pathname)) url.pathname = "/index";
  window.history.replaceState(window.history.state, "", url);
}
