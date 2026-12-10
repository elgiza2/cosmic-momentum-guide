import { getCachedUser } from "@/lib/cachedUser";
import { SquaresFour as PhSquaresFour, Crown as PhCrown, Gift as PhGift, Ticket as PhTicket, Books as PhBooks } from "@phosphor-icons/react";
import { useMyProfile } from "@/lib/profile/myProfile";
import { askConfirm, askText } from "@/components/common/CeyoConfirm";
import { toast } from "sonner";
/** Grok-style home for Ceyo bots and multi-bot groups, backed by real AgentSky chats. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { capturePhonePrompt, phoneBotIdentity } from "@/lib/native/assistantBridge";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Folder,
  MessageSquareDot,
  Pin,
  Star,
  Trash2,
  Grid2X2,
  Loader2,
  Plus,
  Search,
  MoreHorizontal,
} from "lucide-react";
import { ensureNotificationPermission } from "@/lib/notifyJobComplete";
import SEOHead from "@/components/common/SEOHead";
import { Button } from "@/components/ui/button";
import { SubscriptionStar } from "@/components/common/SubscriptionStar";
import "@/styles/subscriptions.css";
import { supabase } from "@/integrations/supabase/client";
import { cachedOwner, readCache, writeCache } from "@/lib/offlineCache";
import { agentApi, type AgentInfo, type SessionInfo } from "@/lib/agentsky/client";
import { loadWorkspace, useWorkspaceStore, workspace } from "@/lib/agentsky/store";
import { promptUpgrade } from "@/lib/upgradeMoment";
import { HubChat } from "./hub/HubChat";
import { WelcomeTour } from "./hub/WelcomeTour";
import { PermissionPromptQueue, permissionQueueReady } from "@/components/permissions/PermissionPromptSheet";
import { NewPeopleChat, PeopleChat, PeopleSection } from "./hub/people/People";
import { setBotLook } from "./hub/botLooks";
import { AgentForm, GroupForm, ProfilePanel, SearchOverlay, type AgentFormValue } from "./hub/HubPanels";
import { BotAvatar, GroupRowAvatar, HubIconButton, type HubLang } from "./hub/HubParts";
import {
  EMPTY_HUB_LOCAL,
  groupPrompt,
  itemKey,
  loadHubLocal,
  makeGroup,
  saveHubLocal,
  voiceFor,
  type AgentGroup,
  type HubLocalState,
} from "./hub/hubStorage";

const DEMO_AGENTS: AgentInfo[] = [
  { id: "demo-main", name: "Ceyo", description: "Your main assistant", color: "mono", prompt: "", isDefault: true, createdAt: "" },
  { id: "demo-helper", name: "Helper", description: "Organizes tasks and replies", color: "ember", prompt: "", isDefault: false, createdAt: "" },
  { id: "demo-analyst", name: "Analyst", description: "Research and data analysis", color: "mint", prompt: "", isDefault: false, createdAt: "" },
  { id: "demo-lead", name: "Trading Lead", description: "Group coordinator", color: "rose", prompt: "", isDefault: false, createdAt: "" },
];
const DEMO_GROUP: AgentGroup = { id: "demo-group", name: "Trading Lead", coordinatorId: "demo-lead", memberIds: ["demo-main", "demo-analyst", "demo-helper"], category: "Trading", createdAt: "" };
const DEMO_SESSIONS: SessionInfo[] = [
  { id: "demo-session-1", agentId: "demo-lead", title: "Transfer order approved", status: "idle", createdAt: new Date().toISOString() },
  { id: "demo-session-2", agentId: "demo-helper", title: "Cleanup done, next step agreed", status: "idle", createdAt: new Date(Date.now() - 720000).toISOString() },
];

function relativeTime(iso: string | undefined, lang: HubLang) {
  if (!iso) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return lang === "ar" ? "دلوقتي" : "now";
  if (minutes < 60) return lang === "ar" ? `${minutes} د` : `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return lang === "ar" ? `${hours} س` : `${hours}h`;
  return new Date(iso).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { month: "short", day: "numeric" });
}

function parseTarget(value: string | null): { kind: "bot" | "group"; id: string } | null {
  if (!value) return null;
  const [kind, ...rest] = value.split(":");
  const id = rest.join(":");
  return (kind === "bot" || kind === "group") && id ? { kind, id } : null;
}

export default function AgentHubPage({ demo = false }: { demo?: boolean }) {
  const live = useWorkspaceStore();
  const rawWs = demo
    ? { ready: true, error: null, agents: DEMO_AGENTS, tier: "pro" as const, models: [], sessions: DEMO_SESSIONS }
    : live;
  const safeAgents = useMemo(() => (rawWs.agents || []).filter((a): a is AgentInfo => !!a && typeof a.id === "string"), [rawWs.agents]);
  const safeSessions = useMemo(() => (rawWs.sessions || []).filter((x) => !!x && typeof x.id === "string"), [rawWs.sessions]);
  const ws = { ...rawWs, agents: safeAgents, sessions: safeSessions };
  const lang = "en" as HubLang;
  const ar = lang === "ar";
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [userId, setUserId] = useState(() => (demo ? "demo" : cachedOwner() || ""));
  const [userAvatar, setUserAvatar] = useState("");
  const [userInitial, setUserInitial] = useState("C");
  const myProfile = useMyProfile();
  const [local, setLocal] = useState<HubLocalState>(demo ? { ...EMPTY_HUB_LOCAL, groups: [DEMO_GROUP] } : EMPTY_HUB_LOCAL);
  const [storageReady, setStorageReady] = useState(demo);
  const [busy, setBusy] = useState(false);
  const [welcomeDone, setWelcomeDone] = useState(false);
  const finishWelcome = useCallback(() => setWelcomeDone(true), []);
  const [formError, setFormError] = useState("");
  const [plusOpen, setPlusOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Notifications bell: there is no in-app inbox (notifications are system
  // notifications), so the bell opens the notification controls instead —
  // browser permission plus the per-bot on/off toggles.
  const [notifyOpen, setNotifyOpen] = useState(false);
  const notifyRef = useRef<HTMLDivElement | null>(null);
  const [notifyPermission, setNotifyPermission] = useState(() => typeof Notification !== "undefined" ? Notification.permission : "default");
  const [botNotify, setBotNotify] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!notifyOpen) return;
    const next: Record<string, boolean> = {};
    for (const a of ws.agents) { try { next[a.id] = localStorage.getItem(`ceyo_bot_notify:${a.id}`) !== "0"; } catch { next[a.id] = true; } }
    setBotNotify(next);
    setNotifyPermission(typeof Notification !== "undefined" ? Notification.permission : "default");
  }, [notifyOpen, ws.agents]);
  useEffect(() => {
    if (!notifyOpen) return;
    const onDown = (e: PointerEvent) => { if (notifyRef.current && !notifyRef.current.contains(e.target as Node)) setNotifyOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [notifyOpen]);
  // Alt+T opens the notifications panel (previously the shortcut did nothing:
  // no handler existed anywhere).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.key.toLowerCase() !== "t") return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      e.preventDefault();
      setNotifyOpen((o) => !o);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  useEffect(() => { try { const saved: unknown = JSON.parse(localStorage.getItem("ceyo_hub_collapsed") || "[]"); if (Array.isArray(saved)) setCollapsed(new Set(saved.filter((v): v is string => typeof v === "string"))); } catch { /* optional preference */ } }, []);
  const toggleCategory = (category: string) => setCollapsed((current) => {
    const next = new Set(current);
    if (next.has(category)) next.delete(category); else next.add(category);
    try { localStorage.setItem("ceyo_hub_collapsed", JSON.stringify([...next])); } catch { /* optional preference */ }
    return next;
  });
  const [hiddenOpen, setHiddenOpen] = useState(false);
  const [rowMenu, setRowMenu] = useState<{ kind: "bot" | "group"; id: string; x: number; y: number; move?: boolean } | null>(null);
  const pressTimer = useRef<number | null>(null);
  const plusRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!plusOpen) return;
    const onDown = (e: PointerEvent) => { if (plusRef.current && !plusRef.current.contains(e.target as Node)) setPlusOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [plusOpen]);
  const pressed = useRef(false);

  useEffect(() => {
    if (!demo) void loadWorkspace();
  }, [demo]);

  useEffect(() => {
    if (demo) return;
    let active = true;
    void getCachedUser().then((u) => {
      if (!active) return;
      setUserId(u?.id || "device");
      const meta = (u?.user_metadata || {}) as Record<string, string>;
      setUserAvatar(meta.avatar_url || meta.picture || meta.photo_url || "");
      setUserInitial(((meta.full_name || meta.name || u?.email || "C")[0] || "C").toUpperCase());
    });
    return () => { active = false; };
  }, [demo]);

  useEffect(() => {
    if (!userId || demo) return;
    setLocal(loadHubLocal(userId));
    setStorageReady(true);
    let active = true;
    const refreshGroups = () => {
      void agentApi.groups().then((groups) => {
        if (!active) return;
        setLocal((current) => ({ ...current, groups: [...current.groups.filter((g) => !!g && typeof g.id === "string" && g.id.startsWith("group-")), ...(Array.isArray(groups) ? groups : []).filter((g): g is AgentGroup => !!g && typeof g.id === "string" && typeof g.coordinatorId === "string").map((g) => ({ ...g, memberIds: Array.isArray(g.memberIds) ? g.memberIds.filter((id) => typeof id === "string") : [] }))] }));
        void loadWorkspace(true);
      }).catch(() => {});
    };
    refreshGroups();
    let hiddenAt = 0;
    const onFocus = () => { if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; } if (hiddenAt && Date.now() - hiddenAt > 120_000) refreshGroups(); hiddenAt = 0; };
    document.addEventListener("visibilitychange", onFocus);
    const timer = 0;
    const onChange = () => { refreshGroups(); void loadWorkspace(true); };
    window.addEventListener("ceyo-workspace-changed", onChange);
    return () => { active = false; void timer; document.removeEventListener("visibilitychange", onFocus); window.removeEventListener("ceyo-workspace-changed", onChange); };
  }, [userId, demo]);

  const updateLocal = useCallback((recipe: (current: HubLocalState) => HubLocalState) => {
    setLocal((current) => {
      const next = recipe(current);
      if (!demo && userId) saveHubLocal(userId, next);
      return next;
    });
  }, [demo, userId]);

  const coordinatorIds = useMemo(() => new Set(local.groups.map((group) => group.coordinatorId)), [local.groups]);
  const directoryAgents = useMemo(
    () => ws.agents.filter((agent) => !coordinatorIds.has(agent.id) && !agent.isTemplate && !agent.mediaOnly),
    [ws.agents, coordinatorIds],
  );
  const primary = directoryAgents.find((agent) => agent.isDefault) || directoryAgents[0] || null;
  useEffect(() => {
    if (demo || !ws.ready) return;
    phoneBotIdentity({ name: primary?.name || "Ceyo", path: primary ? "/?chat=" + encodeURIComponent("bot:" + primary.id) : "/" });
  }, [demo, ws.ready, primary?.id, primary?.name]);
  const orderedAgents = [...directoryAgents].sort((a, b) => Number(a.isDefault) - Number(b.isDefault));
  const groupMembersAgents = demo ? DEMO_AGENTS.filter((agent) => agent.id !== "demo-lead") : ws.agents.filter((agent) => !coordinatorIds.has(agent.id) && !agent.isTemplate && !agent.mediaOnly);

  const chatTarget = parseTarget(params.get("chat"));
  const profileTarget = parseTarget(params.get("profile"));
  const editTarget = parseTarget(params.get("edit"));
  const newKind = params.get("new");
  const activeTarget = profileTarget || editTarget || chatTarget;
  const activeGroup = activeTarget?.kind === "group" ? local.groups.find((group) => group.id === activeTarget.id) : undefined;
  const activeAgent = activeTarget
    ? ws.agents.find((agent) => agent.id === (activeTarget.kind === "group" ? activeGroup?.coordinatorId : activeTarget.id))
    : null;
  const activeSessions = activeAgent ? ws.sessions.filter((session) => session.agentId === activeAgent.id) : [];
  const [resolvedThread, setResolvedThread] = useState<{ botId: string; id: string } | null>(() => {
    if (demo || !activeAgent) return null;
    const id = readCache<string>("thread:" + activeAgent.id);
    return typeof id === "string" ? { botId: activeAgent.id, id } : null;
  });
  const selectedSession = chatTarget && resolvedThread?.botId === activeAgent?.id ? resolvedThread.id : null;
  useEffect(() => {
    if (demo || !chatTarget || !activeAgent) return;
    let active = true;
    const known = readCache<string>("thread:" + activeAgent.id);
    if (typeof known === "string") setResolvedThread((cur) => cur?.botId === activeAgent.id ? cur : { botId: activeAgent.id, id: known });
    void agentApi.openBotThread(activeAgent.id).then(({ session }) => {
      if (!active) return;
      workspace.upsertSession(session);
      setResolvedThread({ botId: activeAgent.id, id: session.id });
      writeCache("thread:" + activeAgent.id, session.id);
    }).catch((error) => { if (active) toast.error(error instanceof Error ? error.message : "Could not open your chat"); });
    return () => { active = false; };
  }, [demo, chatTarget?.kind, chatTarget?.id, activeAgent?.id]);
  const go = useCallback((next: Record<string, string>, replace = false) => {
    setPlusOpen(false);
    setAppsOpen(false);
    setSearchOpen(false);
    setFormError("");
    setParams(next, { replace });
  }, [setParams]);

  const goHome = useCallback(() => {
    // Leaving a chat means you have seen it: stamp it read. Otherwise a
    // session created after the chat was opened (its createdAt is later than
    // the seen stamp from openChat) shows a blue unread dot on the home list
    // — e.g. a just-created bot you just chatted with.
    if (chatTarget) {
      const key = itemKey(chatTarget.kind, chatTarget.id);
      updateLocal((current) => ({ ...current, unread: current.unread.filter((k) => k !== key), seen: { ...current.seen, [key]: new Date().toISOString() } }));
    }
    go({}, false);
  }, [go, chatTarget, updateLocal]);

  // A chat that no longer exists (deleted bot/group, stale link) drops back to the home list.
  useEffect(() => {
    if (!activeTarget || !ws.ready || !storageReady) return;
    if (!activeAgent) goHome();
  }, [activeTarget, activeAgent, goHome, storageReady, ws.ready]);

  const openChat = useCallback((kind: "bot" | "group", id: string, latest = true, sessionId?: string | null) => {
    const next: Record<string, string> = { chat: itemKey(kind, id) };
    const group = kind === "group" ? local.groups.find((item) => item.id === id) : undefined;
    const agentId = group?.coordinatorId || id;
    const latestSession = latest ? ws.sessions.find((session) => session.agentId === agentId) : null;
    const chosen = sessionId === undefined ? latestSession?.id : sessionId;
    if (chosen) next.session = chosen;
    const key = itemKey(kind, id);
    updateLocal((current) => ({ ...current, unread: current.unread.filter((k) => k !== key), seen: { ...current.seen, [key]: new Date().toISOString() } }));
    go(next);
  }, [go, local.groups, ws.sessions, updateLocal]);

  // Assistant/widget prompts continue the same bot thread.
  const phonePrompt = useRef<boolean | null>(null);
  if (phonePrompt.current === null) phonePrompt.current = !demo && !!capturePhonePrompt();
  useEffect(() => {
    if (!phonePrompt.current || !ws.ready || !storageReady || !primary) return;
    phonePrompt.current = false;
    if (!chatTarget) openChat("bot", primary.id);
  }, [ws.ready, storageReady, primary, chatTarget, openChat]);

  const latestFor = useCallback((agentId: string) => ws.sessions.find((session) => session.agentId === agentId), [ws.sessions]);

  const toggleHidden = (key: string, hide: boolean) => {
    updateLocal((current) => ({ ...current, hidden: hide ? [...new Set([...current.hidden, key])] : current.hidden.filter((item) => item !== key) }));
    if (hide) goHome();
  };

  const saveAgent = async (value: AgentFormValue, initial?: AgentInfo | null) => {
    if (demo) { setFormError("Design preview"); return; }
    setBusy(true);
    setFormError("");
    try {
      const payload = { name: value.name, description: value.description, prompt: value.prompt, color: value.color, voiceSettings: value.voice };
      const result = initial ? await agentApi.updateAgent(initial.id, payload) : await agentApi.createAgent(payload);
      if (initial) workspace.updateAgent(result.agent); else workspace.addAgent(result.agent);
      const id = result.agent.id;
      if (value.look) setBotLook(id, value.look);
      updateLocal((current) => ({
        ...current,
        categories: { ...current.categories, [itemKey("bot", id)]: value.category },
        voices: { ...current.voices, [id]: value.voice },
      }));
      openChat("bot", id, false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : ar ? "معرفناش نحفظ البوت." : "Could not save the bot.");
    } finally {
      setBusy(false);
    }
  };

  const saveGroup = async (value: { name: string; memberIds: string[]; category: string }, initial?: AgentGroup | null) => {
    if (demo) { setFormError("Design preview"); return; }
    setBusy(true);
    setFormError("");
    try {
      const members = value.memberIds.map((id) => ws.agents.find((agent) => agent.id === id)).filter((agent): agent is AgentInfo => !!agent);
      const payload = { name: value.name, description: `${members.length} coordinated bots`, prompt: groupPrompt(value.name, members), color: "rose" as const };
      const result = initial ? await agentApi.updateAgent(initial.coordinatorId, payload) : await agentApi.createAgent(payload);
      if (initial) workspace.updateAgent(result.agent); else workspace.addAgent(result.agent);
      const draft = makeGroup({ id: initial?.id, createdAt: initial?.createdAt, name: value.name, coordinatorId: result.agent.id, memberIds: value.memberIds, category: value.category });
      const group = await agentApi.saveGroup(draft);
      updateLocal((current) => ({ ...current, groups: [...current.groups.filter((item) => item.id !== group.id), group] }));
      openChat("group", group.id, false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : ar ? "معرفناش نحفظ الجروب." : "Could not save the group.");
    } finally {
      setBusy(false);
    }
  };

  const deleteBot = async (agent: AgentInfo) => {
    if (demo) return;
    if (!(await askConfirm({ title: ar ? `تمسح ${agent.name}؟` : `Delete ${agent.name}?`, body: ar ? "البوت وتعليماته هيتمسحوا نهائيًا." : "This bot and its instructions will be deleted for good.", confirm: ar ? "مسح" : "Delete", cancel: ar ? "إلغاء" : "Cancel", danger: true }))) return;
    try {
      await agentApi.deleteAgent(agent.id);
      workspace.removeAgent(agent.id);
      updateLocal((current) => ({
        ...current,
        groups: current.groups.map((group) => ({ ...group, memberIds: group.memberIds.filter((id) => id !== agent.id) })),
        categories: Object.fromEntries(Object.entries(current.categories).filter(([key]) => key !== itemKey("bot", agent.id))),
        hidden: current.hidden.filter((key) => key !== itemKey("bot", agent.id)),
      }));
      goHome();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : ar ? "الحذف مكملش." : "Could not delete the bot.");
    }
  };

  const deleteGroup = async (group: AgentGroup) => {
    if (demo) return;
    if (!(await askConfirm({ title: ar ? `تمسح جروب ${group.name}؟` : `Delete ${group.name}?`, body: ar ? "الجروب هيتمسح نهائيًا." : "This group will be deleted for good.", confirm: ar ? "مسح" : "Delete", cancel: ar ? "إلغاء" : "Cancel", danger: true }))) return;
    try {
      await agentApi.deleteAgent(group.coordinatorId);
      workspace.removeAgent(group.coordinatorId);
      updateLocal((current) => ({ ...current, groups: current.groups.filter((item) => item.id !== group.id), hidden: current.hidden.filter((key) => key !== itemKey("group", group.id)) }));
      goHome();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : ar ? "الحذف مكملش." : "Could not delete the group.");
    }
  };

  const categoryFor = (kind: "bot" | "group", id: string, group?: AgentGroup) => group?.category || local.categories[itemKey(kind, id)] || "Unassigned";
  const categories = new Set<string>(["Unassigned"]);
  orderedAgents.forEach((agent) => { if (!agent.isDefault) categories.add(categoryFor("bot", agent.id)); });
  local.groups.forEach((group) => categories.add(categoryFor("group", group.id, group)));

  const isUnread = (key: string, at?: string) => local.unread.includes(key) || (!!at && !!local.seen[key] && at > local.seen[key]);
  const pressProps = (kind: "bot" | "group", id: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      pressed.current = false;
      const x = e.clientX, y = e.clientY;
      pressTimer.current = window.setTimeout(() => { pressed.current = true; setRowMenu({ kind, id, x, y }); }, 450);
    },
    onPointerUp: () => { if (pressTimer.current) window.clearTimeout(pressTimer.current); },
    onPointerLeave: () => { if (pressTimer.current) window.clearTimeout(pressTimer.current); },
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); setRowMenu({ kind, id, x: e.clientX, y: e.clientY }); },
    onClickCapture: (e: React.MouseEvent) => { if (pressed.current) { e.stopPropagation(); e.preventDefault(); pressed.current = false; } },
  });
  const sortPinned = <T,>(items: T[], key: (t: T) => string) => [...items].sort((a, b) => Number(local.pinned.includes(key(b))) - Number(local.pinned.includes(key(a))));

  const renderBotRow = (agent: AgentInfo, hidden = false) => {
    const latest = latestFor(agent.id);
    const key = itemKey("bot", agent.id);
    return (
      <div className="hub-list-row" key={key}>
        <button type="button" className="hub-list-row-main" {...pressProps("bot", agent.id)} data-unread={isUnread(key, latest?.createdAt)} onClick={() => openChat("bot", agent.id)} aria-label={`${ar ? "افتح" : "Open"} ${agent.name}`}>
          <BotAvatar agent={agent} size={36} />
          <span className="hub-row-copy"><span className="hub-row-title"><strong>{local.pinned.includes(key) && <Pin size={12} className="hub-pin" />}{agent.name}</strong><time dir="auto">{relativeTime(latest?.createdAt, lang)}</time></span><span className="hub-row-preview">{latest?.title || (ar ? "ابدأ محادثة" : "Start a conversation")}</span></span>
        </button>
        {hidden && <HubIconButton label={ar ? "إظهار" : "Unhide"} onClick={() => toggleHidden(key, false)}><EyeOff size={16} /></HubIconButton>}
      </div>
    );
  };

  const renderGroupRow = (group: AgentGroup, hidden = false) => {
    const latest = latestFor(group.coordinatorId);
    const key = itemKey("group", group.id);
    const members = group.memberIds.map((id) => ws.agents.find((agent) => agent.id === id)).filter((agent): agent is AgentInfo => !!agent);
    return (
      <div className="hub-list-row" key={key}>
        <button type="button" className="hub-list-row-main" {...pressProps("group", group.id)} data-unread={isUnread(key, latest?.createdAt)} onClick={() => openChat("group", group.id)} aria-label={`${ar ? "افتح" : "Open"} ${group.name}`}>
          <GroupRowAvatar label={group.name} portraits={members.map((member) => <BotAvatar key={member.id} agent={member} size={22} />)} />
          <span className="hub-row-copy"><span className="hub-row-title"><strong>{local.pinned.includes(key) && <Pin size={12} className="hub-pin" />}{group.name}</strong><time dir="auto">{relativeTime(latest?.createdAt, lang)}</time></span><span className="hub-row-preview">{latest?.title || members.map((member) => member.name).join(" · ")}</span></span>
        </button>
        {hidden && <HubIconButton label={ar ? "إظهار" : "Unhide"} onClick={() => toggleHidden(key, false)}><EyeOff size={16} /></HubIconButton>}
      </div>
    );
  };

  const listContent = (
    <aside className="hub-home" aria-label={ar ? "البوتات والجروبات" : "Bots and groups"}>
      <header className="hub-home-header">
        <button type="button" aria-label="Account" className="hub-user-avatar" onClick={() => nav("/settings")}>{(myProfile?.avatarUrl || userAvatar) ? <img src={myProfile?.avatarUrl || userAvatar} alt="" /> : <span>{(myProfile?.displayName?.[0] || userInitial).toUpperCase()}</span>}</button>
        <div className="hub-plus-wrap" ref={notifyRef}>
          <HubIconButton label={ar ? "الإشعارات" : "Notifications"} active={notifyOpen} onClick={() => setNotifyOpen((open) => !open)}><Bell size={22} /></HubIconButton>
          {notifyOpen && <div className="hub-menu hub-plus-menu hub-notify-menu" role="dialog" aria-label={ar ? "الإشعارات" : "Notifications"}>
            <div className="hub-notify-head"><strong>{ar ? "الإشعارات" : "Notifications"}</strong></div>
            <div className="hub-notify-row">
              <span>{notifyPermission === "granted" ? (ar ? "إشعارات المتصفح شغالة" : "Browser notifications on") : notifyPermission === "denied" ? (ar ? "المتصفح مانع الإشعارات" : "Browser notifications blocked") : (ar ? "إشعارات المتصفح لسه متفعّلتش" : "Browser notifications not enabled")}</span>
              {notifyPermission !== "granted" && <button type="button" onClick={() => void (async () => { await ensureNotificationPermission(); setNotifyPermission(typeof Notification !== "undefined" ? Notification.permission : "default"); })()}>{ar ? "فعّل" : "Enable"}</button>}
            </div>
            <p className="hub-notify-note">{ar ? "الردود اللي بتخلص والرسايل الجديدة بتوصل كإشعارات نظام." : "Finished bot replies and new messages arrive as system notifications."}</p>
            <div className="hub-notify-bots">
              {orderedAgents.map((a) => (
                <button type="button" key={a.id} onClick={() => { const next = !(botNotify[a.id] ?? true); setBotNotify((c) => ({ ...c, [a.id]: next })); try { localStorage.setItem(`ceyo_bot_notify:${a.id}`, next ? "1" : "0"); } catch { /* storage unavailable */ } }}>
                  <BotAvatar agent={a} size={28} /><span>{a.name}</span><small>{(botNotify[a.id] ?? true) ? (ar ? "شغالة" : "On") : (ar ? "مقفولة" : "Off")}</small>
                </button>
              ))}
            </div>
          </div>}
        </div>
        <div className="hub-plus-wrap" ref={plusRef}>
          <HubIconButton label={ar ? "إنشاء" : "Create"} onClick={() => setPlusOpen((open) => !open)} active={plusOpen}><Plus size={22} /></HubIconButton>
          {plusOpen && <div className="hub-menu hub-plus-menu" role="menu"><button type="button" role="menuitem" onClick={() => go({ new: "bot" })}>{ar ? "بوت جديد" : "New Bot"}</button><button type="button" role="menuitem" onClick={() => go({ new: "pgroup" })}>{ar ? "جروب جديد" : "New Group"}</button><button type="button" role="menuitem" onClick={() => go({ new: "dm" })}>{ar ? "رسالة لشخص" : "New Message"}</button></div>}
        </div>
      </header>

      {!demo && <WelcomeTour ar={ar} onDone={finishWelcome} />}
      {!demo && permissionQueueReady(ws.ready, welcomeDone) && <PermissionPromptQueue ar={ar} ready={ws.ready} />}
      <div className="hub-home-scroll">
        {primary ? (
          <button type="button" className="hub-primary-button" onClick={() => openChat("bot", primary.id)}>
            <span className="hub-primary-character"><BotAvatar agent={primary} size={104} state="idle" /><i className="hub-primary-star"><Star size={13} fill="currentColor" strokeWidth={0} /></i></span>
            <strong>{isUnread(itemKey("bot", primary.id), latestFor(primary.id)?.createdAt) && <span className="hub-unread-dot" />}{primary.name}</strong>
          </button>
        ) : !ws.ready ? <div className="hub-primary-skeleton"><Loader2 size={24} className="animate-spin" /></div> : null}

        
        {!demo && <PeopleSection lang={lang} agents={ws.agents} active={params.get("people")} onOpen={(id) => go({ people: id })} />}

        {ws.error && <div className="hub-workspace-error"><p>{ar ? "البوتات مش متاحة دلوقتي. المحادثة الأساسية لسه شغالة." : "Your bots are unavailable right now. Quick Chat still works."}</p><button type="button" onClick={() => void loadWorkspace(true)}>{ar ? "حاول تاني" : "Try again"}</button></div>}

        {ws.ready && (() => {
          const bots = orderedAgents.filter((agent) => !agent.isDefault && categoryFor("bot", agent.id) === "Unassigned" && !local.hidden.includes(itemKey("bot", agent.id)));
          const groups = local.groups.filter((group) => categoryFor("group", group.id, group) === "Unassigned" && !local.hidden.includes(itemKey("group", group.id)));
          if (!bots.length && !groups.length) return null;
          const hasSections = [...categories].some((c) => c !== "Unassigned" && (orderedAgents.some((a) => !a.isDefault && categoryFor("bot", a.id) === c && !local.hidden.includes(itemKey("bot", a.id))) || local.groups.some((g) => categoryFor("group", g.id, g) === c && !local.hidden.includes(itemKey("group", g.id)))));
          const rows = <div className="hub-category-rows hub-flat-rows">{sortPinned(groups, (g) => itemKey("group", g.id)).map((group) => renderGroupRow(group))}{sortPinned(bots, (a) => itemKey("bot", a.id)).map((agent) => renderBotRow(agent))}</div>;
          const unassignedCollapsed = collapsed.has("Unassigned");
          return hasSections ? <section className="hub-category" data-collapsed={unassignedCollapsed}><button type="button" className="hub-category-title" onClick={(e) => { e.stopPropagation(); toggleCategory("Unassigned"); }} aria-expanded={!unassignedCollapsed}><span>Unassigned</span><ChevronDown size={14} /></button>{!unassignedCollapsed && rows}</section> : rows;
        })()}

        {ws.ready && [...categories].filter((category) => category !== "Unassigned").sort((a, b) => a.localeCompare(b)).map((category) => {
          const bots = orderedAgents.filter((agent) => !agent.isDefault && categoryFor("bot", agent.id) === category && !local.hidden.includes(itemKey("bot", agent.id)));
          const groups = local.groups.filter((group) => categoryFor("group", group.id, group) === category && !local.hidden.includes(itemKey("group", group.id)));
          if (!bots.length && !groups.length) return null;
          const isCollapsed = collapsed.has(category);
          return (
            <section className="hub-category" key={category} data-collapsed={isCollapsed}>
              <button type="button" className="hub-category-title" onClick={(e) => { e.stopPropagation(); toggleCategory(category); }} aria-expanded={!isCollapsed}><span>{category}</span><ChevronDown size={14} /></button>
              {!isCollapsed && <div className="hub-category-rows">{groups.map((group) => renderGroupRow(group))}{bots.map((agent) => renderBotRow(agent))}</div>}
            </section>
          );
        })}


        {local.hidden.length > 0 && (
          <section className="hub-hidden-section">
            <button type="button" className="hub-hidden-title" onClick={() => setHiddenOpen((open) => !open)}><span>{ar ? "المحادثات المخفية" : "Hidden chats"}<small>{local.hidden.length}</small></span><ChevronRight size={15} /></button>
            {hiddenOpen && <div className="hub-category-rows">{local.groups.filter((group) => local.hidden.includes(itemKey("group", group.id))).map((group) => renderGroupRow(group, true))}{orderedAgents.filter((agent) => local.hidden.includes(itemKey("bot", agent.id))).map((agent) => renderBotRow(agent, true))}</div>}
          </section>
        )}
      </div>

      <div className="hub-home-bottom">
        <div className="hub-apps-wrap">
          <div className="hub-subscription-tools">
            <Button variant="ghost" size="icon" className="hub-subscription-star" aria-label={ar ? "الاشتراكات" : "Subscriptions"} title={ar ? "الاشتراكات" : "Subscriptions"} onClick={() => { setAppsOpen(false); nav("/settings/plans"); }}><SubscriptionStar/></Button>
            <HubIconButton label={ar ? "المزيد" : "More"} className="hub-apps-btn" active={appsOpen} onClick={() => setAppsOpen((open) => !open)}><MoreHorizontal size={22} strokeWidth={1.8} /></HubIconButton>
          </div>
          {appsOpen && <div className="hub-backdrop" onPointerDown={() => setAppsOpen(false)} />}
          {appsOpen && (
            <div className="hub-menu hub-apps-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => { setAppsOpen(false); nav("/library"); }}><span className="hub-menu-glyph" data-tone="amber"><PhBooks size={17} weight="fill" /></span><span className="hub-menu-label">{ar ? "المكتبة" : "Library"}</span></button>
              <button type="button" role="menuitem" onClick={() => { setAppsOpen(false); nav("/settings/apps"); }}><span className="hub-menu-glyph" data-tone="blue"><PhSquaresFour size={17} weight="fill" /></span><span className="hub-menu-label">{ar ? "التكاملات" : "Integrations"}</span></button>
              {!demo && (
                <>
                  <button type="button" role="menuitem" onClick={() => { setAppsOpen(false); nav("/settings/plans"); }}><span className="hub-menu-glyph" data-tone="lime"><PhCrown size={17} weight="fill" /></span><span className="hub-menu-label">Ceyo Pro</span></button>
                  <button type="button" role="menuitem" onClick={() => { setAppsOpen(false); nav("/settings/referrals"); }}><span className="hub-menu-glyph" data-tone="pink"><PhGift size={17} weight="fill" /></span><span className="hub-menu-label">{ar ? "اكسب Pro" : "Win Pro"}</span></button>
                  <button type="button" role="menuitem" onClick={() => { setAppsOpen(false); nav("/settings/gift-cards"); }}><span className="hub-menu-glyph" data-tone="violet"><PhTicket size={17} weight="fill" /></span><span className="hub-menu-label">{ar ? "بطاقات الهدايا" : "Gift cards"}</span></button>
                </>
              )}
            </div>
          )}
        </div>
        <button type="button" className="hub-search-trigger" onClick={() => setSearchOpen(true)}><Search size={18} /><span>{ar ? "بحث" : "Search"}</span></button>
      </div>
      {rowMenu && <div className="hub-backdrop" onPointerDown={() => setRowMenu(null)} />}
      {rowMenu && (() => {
        const key = itemKey(rowMenu.kind, rowMenu.id);
        const group = rowMenu.kind === "group" ? local.groups.find((g) => g.id === rowMenu.id) : undefined;
        const agent = rowMenu.kind === "bot" ? ws.agents.find((a) => a.id === rowMenu.id) : undefined;
        const close = () => setRowMenu(null);
        const top = Math.min(rowMenu.y, (typeof window !== "undefined" ? window.innerHeight : 800) - 330);
        const setCategory = (category: string) => {
          if (group) updateLocal((c) => ({ ...c, groups: c.groups.map((g) => g.id === group.id ? { ...g, category } : g) }));
          else updateLocal((c) => ({ ...c, categories: { ...c.categories, [key]: category } }));
          close();
        };
        const existing = [...categories].filter((c) => c !== "Unassigned");
        return (
          <div className="hub-menu hub-row-menu" role="menu" style={{ top: Math.max(12, top) }}>
            {!rowMenu.move ? (<>
              <button type="button" role="menuitem" onClick={() => { updateLocal((c) => ({ ...c, unread: [...new Set([...c.unread, key])] })); close(); }}><MessageSquareDot size={20} />Mark Unread</button>
              <button type="button" role="menuitem" onClick={() => { updateLocal((c) => ({ ...c, pinned: c.pinned.includes(key) ? c.pinned.filter((k) => k !== key) : [...c.pinned, key] })); close(); }}><Pin size={20} />{local.pinned.includes(key) ? "Unpin" : "Pin"}</button>
              <button type="button" role="menuitem" onClick={() => setRowMenu({ ...rowMenu, move: true })}><Folder size={20} />Move to<ChevronRight size={18} className="hub-menu-chev" /></button>
              <button type="button" role="menuitem" data-danger="true" onClick={() => { toggleHidden(key, true); close(); }}><EyeOff size={20} />Hide</button>
              <button type="button" role="menuitem" data-danger="true" onClick={() => { close(); if (group) void deleteGroup(group); else if (agent) void deleteBot(agent); }}><Trash2 size={20} />Delete</button>
            </>) : (<>
              <button type="button" role="menuitem" onClick={() => setRowMenu({ ...rowMenu, move: false })}><ChevronLeft size={20} />Back</button>
              {existing.map((c) => <button type="button" role="menuitem" key={c} onClick={() => setCategory(c)}><Folder size={20} />{c}</button>)}
              <button type="button" role="menuitem" onClick={() => { close(); void askText({ title: ar ? "قسم جديد" : "New section", placeholder: ar ? "اسم القسم" : "Section name", confirm: ar ? "إضافة" : "Add", cancel: ar ? "إلغاء" : "Cancel" }).then((name) => { if (name) setCategory(name.slice(0, 40)); }); }}><Plus size={20} />New section</button>
              {existing.length > 0 && <button type="button" role="menuitem" onClick={() => setCategory("Unassigned")}><Folder size={20} />Unassigned</button>}
            </>)}
          </div>
        );
      })()}
    </aside>
  );

  let content: ReactNode = null;

  if (newKind === "bot") content = <AgentForm lang={lang} busy={busy} error={formError} onSubmit={(value) => void saveAgent(value)} onCancel={goHome} />;
  else if (newKind === "dm" || newKind === "pgroup") content = <NewPeopleChat lang={lang} mode={newKind === "dm" ? "dm" : "group"} agents={directoryAgents} onCancel={goHome} onOpened={(id) => go({ people: id })} />;
  else if (params.get("people")) content = <PeopleChat key={params.get("people")!} lang={lang} threadId={params.get("people")!} agents={directoryAgents} onBack={goHome} />;
  else if (newKind === "group") content = <GroupForm lang={lang} agents={groupMembersAgents} busy={busy} error={formError} onSubmit={(value) => void saveGroup(value)} onCancel={goHome} />;
  else if (profileTarget && activeAgent) content = <ProfilePanel lang={lang} agent={activeAgent} group={activeGroup} agents={ws.agents} sessions={activeSessions} onBack={() => chatTarget ? openChat(chatTarget.kind, chatTarget.id, false, selectedSession) : goHome()} onEdit={() => go({ edit: itemKey(profileTarget.kind, profileTarget.id) })} onOpenChat={() => openChat(profileTarget.kind, profileTarget.id)} onRename={activeGroup ? (name) => void saveGroup({ name, memberIds: activeGroup.memberIds, category: activeGroup.category || "Unassigned" }, activeGroup) : undefined} onMakePrimary={!demo && !activeGroup && !activeAgent.isDefault ? () => { void askConfirm({ title: `Make ${activeAgent.name} your primary bot?`, body: "Your other bots and chat history stay saved.", confirm: "Replace" }).then(async (yes) => { if (!yes) return; try { await agentApi.makePrimary(activeAgent.id); await loadWorkspace(true); toast.success("Primary bot updated"); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not replace primary bot"); } }); } : undefined} onComputer={() => nav("/settings/computer")} onDelete={!activeAgent.isDefault ? () => activeGroup ? void deleteGroup(activeGroup) : void deleteBot(activeAgent) : undefined} />;
  else if (editTarget?.kind === "bot" && activeAgent) content = <AgentForm lang={lang} initial={activeAgent} category={categoryFor("bot", activeAgent.id)} voice={activeAgent.voiceSettings || voiceFor(local, activeAgent.id)} busy={busy} error={formError} onSubmit={(value) => void saveAgent(value, activeAgent)} onCancel={() => go({ profile: itemKey("bot", activeAgent.id) })} />;
  else if (editTarget?.kind === "group" && activeGroup) content = <GroupForm lang={lang} initial={activeGroup} agents={groupMembersAgents} busy={busy} error={formError} onSubmit={(value) => void saveGroup(value, activeGroup)} onCancel={() => go({ profile: itemKey("group", activeGroup.id) })} />;
  else if (chatTarget && activeAgent) content = <HubChat lang={lang} voiceSettings={activeAgent.voiceSettings || voiceFor(local, activeAgent.id)} voicePreferences={local.voices} agent={activeAgent} group={activeGroup} agents={ws.agents} sessions={activeSessions} sessionId={demo ? "demo" : selectedSession} tier={ws.tier} models={ws.models} demo={demo} onSession={(id) => openChat(chatTarget.kind, chatTarget.id, false, id)} onBack={goHome} onProfile={() => go({ profile: itemKey(chatTarget.kind, chatTarget.id) })} onHide={() => toggleHidden(itemKey(chatTarget.kind, chatTarget.id), true)} onDelete={!activeAgent.isDefault ? () => activeGroup ? void deleteGroup(activeGroup) : void deleteBot(activeAgent) : undefined} onMarkUnread={() => { const k = itemKey(chatTarget.kind, chatTarget.id); updateLocal((c) => ({ ...c, unread: [...new Set([...c.unread, k])] })); }}  onSwitchBot={(id) => openChat("bot", id)} />;
  const contentOpen = content !== null;

  return (
    <div className="agent-hub" data-first-screen-ready={ws.ready && storageReady} data-content-open={contentOpen} dir={ar ? "rtl" : "ltr"}>
      <SEOHead path="/" title={ar ? "Ceyo — بوتاتك وجروباتك" : "Ceyo — Your bots and groups"} description={ar ? "اتكلم مع Ceyo واعمل بوتات وجروبات ذكية لكل شغلك." : "Chat with Ceyo and create personal bots and coordinated groups for your work."} />
      {listContent}
      <main className="hub-content">{content || <section className="ceyo-desktop-welcome"><div aria-hidden="true">{primary && <BotAvatar agent={primary} size={104} state="idle" />}</div><h1>{primary ? `Hello, ${primary.name}` : "Ceyo"}</h1>{primary && <Button variant="neutral" className="ceyo-desktop-start" onClick={() => openChat("bot", primary.id)}>Start chatting</Button>}<Button variant="ghost" onClick={() => go({ new: "bot" })}><Plus size={18} />New bot</Button></section>}</main>
      {/* B11: People stays visible once a bot/chat opens — the home list is
          hidden on phones in that state, so this copy renders alongside the
          main content area instead of only inside the home view. */}
      {!demo && <div className="hub-people-persistent"><PeopleSection lang={lang} agents={ws.agents} active={params.get("people")} onOpen={(id) => go({ people: id })} /></div>}
      {searchOpen && <SearchOverlay lang={lang} agents={orderedAgents} groups={local.groups} sessions={ws.sessions} onClose={() => setSearchOpen(false)} onBot={(id) => openChat("bot", id)} onGroup={(id) => openChat("group", id)} onSession={(session) => { const group = local.groups.find((item) => item.coordinatorId === session.agentId); openChat(group ? "group" : "bot", group?.id || session.agentId, false, session.id); }} onPeople={(id) => go({ people: id })} />}
    </div>
  );
}

export function AgentHubNewPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate("/?new=bot", { replace: true }); }, [navigate]);
  return null;
}
