import { userErrorText } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import "@/styles/ceyo.css";
import "@/styles/settings-polish.css";
import { ResourceList } from "@/components/agent/ResourceList";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { loadArtifact } from "@/lib/computer/artifactClient";
import { toast } from "sonner";
import { fileToAvatar, writeGroupAvatar } from "./chatPrefs";
import { MemoryBank, SkillsList } from "./BotBrain";
import {
  Bot,
  Camera,
  Check,
  ChevronLeft,
  Copy,
  ImageIcon,
  MoreHorizontal,
  Trash2,
  ChevronRight,
  Clock3,
  FileText,
  Library,
  MessageSquareText,
  Pencil,
  Play,
  RotateCcw,
  Search,
  Users,
  X,
  Star,
  Share2,
  Monitor,
  Bell,
} from "lucide-react";
import type { AgentColor, AgentInfo, SessionInfo } from "@/lib/agentsky/client";
import type { AgentGroup, VoiceSettings } from "./hubStorage";
import { peopleApi, personLabel, type PersonInfo, type ThreadSummary } from "@/lib/people/peopleApi";
import { DEFAULT_VOICE } from "./hubStorage";
import { BOT_COLORS, BOT_SHAPES, agentColorFor, lookFor, type BotLook } from "./botLooks";
import {
  BackButton,
  BotAvatar,
  ColorSwatches,
  EmptySearch,
  FormFooter,
  GroupAvatar,
  HubIconButton,
  SelectionToggle,
  type HubLang,
} from "./HubParts";

export type AgentFormValue = {
  name: string;
  description: string;
  prompt: string;
  color: AgentColor;
  category: string;
  voice: VoiceSettings;
  look?: BotLook;
};

export function AgentForm({
  lang,
  initial,
  category = "Unassigned",
  voice = DEFAULT_VOICE,
  busy,
  error,
  onSubmit,
  onCancel,
  title,
  cta,
}: {
  title?: string;
  cta?: string;
  lang: HubLang;
  initial?: AgentInfo | null;
  category?: string;
  voice?: VoiceSettings;
  busy: boolean;
  error: string;
  onSubmit: (value: AgentFormValue) => void;
  onCancel: () => void;
}) {
  const start = initial ? lookFor(initial) : { shape: "circle", hex: "#ffffff" };
  const [name, setName] = useState(initial?.name || "");
  const [shape, setShape] = useState(start.shape);
  const [hex, setHex] = useState(start.hex);
  const v = voice;
  const [description, setDescription] = useState(initial?.description || "");
  const [prompt, setPrompt] = useState(initial?.prompt || "");
  const ar = false;
  const look = { shape, hex };
  const ok = name.trim().length >= 2 && !busy;
  const submit = () => {
    if (!ok) return;
    const n = name.trim();
    onSubmit({
      name: n,
      description: description.trim() || `${n} — Ceyo agent`,
      prompt: prompt.trim() || `You are ${n}, a Ceyo agent. Be helpful, clear and concise. Reply in the user's language.`,
      color: agentColorFor(hex),
      category,
      voice: v,
      look,
    });
  };
  return (
    <section className="gx-create">
      <header className="gx-create-head"><button type="button" className="gx-round" aria-label="Close" onClick={onCancel}><X size={22} /></button><h1>{title || (initial ? (ar ? "تعديل الوكيل" : "Edit agent") : (ar ? "وكيل جديد" : "Create new agent"))}</h1></header>
      <div className="gx-create-body">
        <div className="gx-create-preview"><BotAvatar agent={{ name: name || "Agent", color: agentColorFor(hex), isDefault: false }} look={look} size={96} /></div>
        <input className="gx-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={ar ? "الاسم (مثلاً: باحث)" : "Name (e.g. Researcher)"} aria-label={ar ? "الاسم" : "Name"} onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
        {title !== "" && <p className="st-field-label">{ar ? "الشكل" : "Shape"}</p>}
        <div className="gx-shapes">{BOT_SHAPES.map((s) => (
          <button type="button" key={s.id} aria-label={s.id} data-active={shape === s.id} onClick={() => setShape(s.id)}>
            <BotAvatar agent={{ name: s.id, color: "mono", isDefault: false }} look={{ shape: s.id, hex: "#7a7a7a" }} size={34} />
          </button>
        ))}</div>
        {title !== "" && <p className="st-field-label">{ar ? "اللون" : "Color"}</p>}
        <div className="gx-colors">{BOT_COLORS.map((c) => <button type="button" key={c.hex} aria-label={c.hex} data-active={hex === c.hex} style={{ background: c.hex }} onClick={() => setHex(c.hex)} />)}</div>
        {title !== "" && <p className="st-field-label">Persona</p>}
        {title !== "" && <textarea className="cx-persona" dir="auto" maxLength={4000} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="How should this bot behave? e.g. A friendly fitness coach who answers in short, motivating messages." aria-label="Persona" />}
      </div>
      {error && <p className="gx-error" role="alert">{userErrorText(error)}</p>}
      <div className="gx-create-foot"><button type="button" className="gx-create-cta" disabled={!ok} onClick={submit}>{busy ? "…" : cta || (initial ? (ar ? "حفظ" : "Save") : (ar ? "إنشاء" : "Create"))}</button></div>
    </section>
  );
}

export function GroupForm({
  lang,
  initial,
  agents,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  lang: HubLang;
  initial?: AgentGroup | null;
  agents: AgentInfo[];
  busy: boolean;
  error: string;
  onSubmit: (value: { name: string; memberIds: string[]; category: string }) => void;
  onCancel: () => void;
}) {
  void lang;
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(initial?.name || "");
  const [members, setMembers] = useState<string[]>(initial?.memberIds || []);
  const [q, setQ] = useState("");
  const category = initial?.category || "Unassigned";
  const toggle = (id: string) => setMembers((c) => c.includes(id) ? c.filter((x) => x !== id) : c.length >= 8 ? c : [...c, id]);
  const shown = agents.filter((a) => !q || a.name.toLowerCase().includes(q.toLowerCase()));
  const chosen = members.map((id) => agents.find((a) => a.id === id)).filter((a): a is AgentInfo => !!a);
  const finish = (skip: boolean) => {
    const n = skip || !name.trim() ? chosen.map((a) => a.name).slice(0, 3).join(", ") : name.trim();
    onSubmit({ name: n.slice(0, 60), memberIds: members, category });
  };
  if (step === 2) return (
    <section className="gx-create">
      <header className="gx-create-head"><button type="button" className="gx-round" aria-label="Back" onClick={() => setStep(1)}><ChevronRight size={22} style={{ transform: "rotate(180deg)" }} /></button><h1>New Group Chat</h1></header>
      <div className="gx-create-body gx-center">
        <div className="gx-group-preview">{chosen.slice(0, 3).map((a, i) => <span key={a.id} style={{ zIndex: 3 - i }}><BotAvatar agent={a} size={56} /></span>)}</div>
        <input className="gx-name gx-name-soft" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Project Falcon" />
        {error && <p className="hub-error" role="alert">{userErrorText(error)}</p>}
      </div>
      <button type="button" className="gx-create-cta" data-variant={name.trim() ? "solid" : "outline"} disabled={busy} onClick={() => finish(!name.trim())}>{busy ? "…" : name.trim() ? "Create" : "Skip"}</button>
    </section>
  );
  return (
    <section className="gx-create">
      <header className="gx-create-head"><button type="button" className="gx-round" aria-label="Close" onClick={onCancel}><X size={22} /></button><h1>New Group Chat</h1><button type="button" className="gx-next" disabled={members.length < 2} onClick={() => setStep(2)}>Next</button></header>
      <div className="gx-pick-list">
        {members.length > 0 && <p className="gx-selected">{members.length} selected</p>}
        {shown.map((a) => (
          <button type="button" key={a.id} className="gx-pick" onClick={() => toggle(a.id)}>
            <BotAvatar agent={a} size={30} /><span>{a.name}</span>{members.includes(a.id) && <Check size={22} />}
          </button>
        ))}
        {agents.length < 2 && <p className="gx-selected">Create at least two bots first.</p>}
      </div>
      <div className="gx-bottom-search gx-abs"><Search size={20} /><input placeholder={members.length ? "Add another" : "Search Bots"} value={q} onChange={(e) => setQ(e.target.value)} /></div>
    </section>
  );
}

export function ProfilePanel({
  lang,
  agent,
  group,
  agents,
  sessions,
  onBack,
  onEdit,
  onOpenChat,
  onRename,
  onDelete,
  onMakePrimary,
  onComputer,
}: {
  lang: HubLang;
  agent: AgentInfo;
  group?: AgentGroup;
  agents: AgentInfo[];
  sessions: SessionInfo[];
  onBack: () => void;
  onEdit: () => void;
  onOpenChat: () => void;
  onRename?: (name: string) => void;
  onDelete?: () => void;
  onMakePrimary?: () => void;
  onComputer?: () => void;
}) {
  void sessions; void onOpenChat;
  const [notify, setNotify] = useState(() => { try { return localStorage.getItem(`ceyo_bot_notify:${agent.id}`) !== "0"; } catch { return true; } });
  const ar = false;
  const [view, setView] = useState<"main" | "routines" | "library" | "members" | "edit" | "avatar" | "memory" | "skills">("main");
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const title = group?.name || agent.name;
  const members = group?.memberIds.map((id) => agents.find((item) => item.id === id)).filter((item): item is AgentInfo => !!item) || [];
  const id = group?.id || agent.id;
  const big = group ? <GroupAvatar group={group} agents={agents} size={64} className="cx-profile-group" /> : <BotAvatar agent={agent} size={96} state="hello" />;

  const Head = ({ title: t, back, right }: { title?: string; back: () => void; right?: ReactNode }) => (
    <header className="cx-sub-head"><button type="button" className="cx-circle cx-glass cx-lg" aria-label="Back" onClick={back}><ChevronLeft size={22} /></button>{t && <h1>{t}</h1>}<span className="cx-sub-right">{right}</span></header>
  );

  if (view === "routines" || view === "library") return (
    <section className="cx-sub" key={view}>
      <Head title={view === "routines" ? (ar ? "الروتينات" : "Routines") : (ar ? "المكتبة" : "Library")} back={() => setView("main")} />
      <ResourceList kind={view === "routines" ? "routines" : "files"} botId={agent.id} primary={agent.isDefault} />
    </section>
  );

  if (view === "memory" || view === "skills") return (
    <section className="cx-sub" key={view}>
      <Head title={view === "memory" ? "Memory" : "Skills"} back={() => setView("main")} />
      {view === "memory" ? <MemoryBank botId={agent.id} /> : <SkillsList botId={agent.id} />}
    </section>
  );

  if (view === "members") return (
    <section className="cx-sub" key={view}>
      <Head title={ar ? "الأعضاء" : "Members"} back={() => setView("main")} />
      <p className="cx-members-count">{members.length} {ar ? "عضو" : "members"}</p>
      <div className="cx-card cx-members">{members.map((m) => <div key={m.id} className="cx-member">
        <BotAvatar agent={m} size={40} state="hello" />
        <span className="cx-member-name" dir="auto">{m.name}</span>
        {m.isDefault && <em className="cx-member-tag">{ar ? "أساسي" : "Primary"}</em>}
      </div>)}</div>
    </section>
  );

  if (view === "edit" && group) return <EditGroup lang={lang} group={group} agents={agents} onBack={() => setView("main")} onAvatar={() => setView("avatar")} onSave={(n) => { onRename?.(n); setView("main"); }} />;
  if (view === "avatar" && group) return <GroupAvatarPage lang={lang} group={group} agents={agents} onBack={() => setView("edit")} />;

  return (
    <section className="cx-sub" key="main">
      <Head back={onBack} right={<>
        <Button type="button" variant="ghost" size="icon" className="cx-circle cx-lg cx-head-menu" aria-label="Menu" title="More" onClick={() => setMenu((o) => !o)}><MoreHorizontal size={20} /></Button>
        {menu && <div className="cx-scrim" onPointerDown={() => setMenu(false)} />}
        {menu && <div className="cx-pop cx-pop-down" role="menu">
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(id).then(() => setCopied(true)); setMenu(false); }}><Copy size={19} />{ar ? "نسخ المعرّف" : "Copy ID"}</button>
          {!group && !agent.isDefault && onMakePrimary && <button type="button" onClick={() => { setMenu(false); onMakePrimary(); }}><Star size={19} />{ar ? "اجعله البوت الأساسي" : "Replace Primary Bot"}</button>}
          {onDelete && <button type="button" data-danger="true" onClick={() => { setMenu(false); onDelete(); }}><Trash2 size={19} />{group ? (ar ? "حذف الجروب" : "Delete Group Chat") : (ar ? "حذف البوت" : "Delete Bot")}</button>}
        </div>}
      </>} />
      <div className="cx-profile">
        <div className="cx-profile-avatar">{big}</div>
        <h2 dir="auto">{title}{!group && agent.isDefault && <Star size={16} className="cx-gold" fill="currentColor" />}</h2>
        <button type="button" className="cx-pill-btn" onClick={() => group ? setView("edit") : onEdit()}>{ar ? "تعديل" : "Edit"}</button>
        {copied && <p className="cx-copied">{ar ? "اتنسخ" : "Copied"}</p>}
        <div className="cx-card">
          <button type="button" onClick={() => setView("routines")}><Clock3 size={20} /><span>{ar ? "الروتينات" : "Routines"}</span><ChevronRight size={18} /></button>
          <button type="button" onClick={() => setView("library")}><Library size={20} /><span>{ar ? "المكتبة" : "Library"}</span><ChevronRight size={18} /></button>
          {!group && <button type="button" onClick={() => onComputer?.()}><Monitor size={20} /><span>{ar ? "الكمبيوتر" : "Computer"}</span><ChevronRight size={18} /></button>}
          {!group && <button type="button" onClick={() => setNotify((n) => { const next = !n; try { localStorage.setItem(`ceyo_bot_notify:${agent.id}`, next ? "1" : "0"); } catch { /* storage unavailable */ } return next; })}><Bell size={20} /><span>{ar ? "الإشعارات" : "Notifications"}</span><small>{notify ? (ar ? "شغالة" : "On") : (ar ? "مقفولة" : "Off")}</small></button>}
          {group && <button type="button" onClick={() => setView("members")}><Users size={20} /><span>{ar ? "الأعضاء" : "Members"}</span><small>{members.length}</small><ChevronRight size={18} /></button>}
        </div>
      </div>
    </section>
  );
}

function EditGroup({ lang, group, agents, onBack, onAvatar, onSave }: { lang: HubLang; group: AgentGroup; agents: AgentInfo[]; onBack: () => void; onAvatar: () => void; onSave: (name: string) => void }) {
  const ar = false;
  const [name, setName] = useState(group.name);
  const changed = name.trim().length > 0 && name.trim() !== group.name;
  return (
    <section className="cx-sub">
      <header className="cx-sub-head"><button type="button" className="cx-circle cx-glass cx-lg" aria-label="Back" onClick={onBack}><ChevronLeft size={22} /></button><h1>{ar ? "تعديل الجروب" : "Edit Group Chat"}</h1><span className="cx-sub-right"><button type="button" className="cx-done-pill" disabled={!changed} onClick={() => onSave(name.trim().slice(0, 60))}>{ar ? "تم" : "Done"}</button></span></header>
      <div className="cx-edit">
        <button type="button" className="cx-profile-avatar cx-edit-avatar" onClick={onAvatar}><GroupAvatar group={group} agents={agents} size={64} className="cx-profile-group" /><span className="cx-pencil"><Pencil size={17} /></span></button>
        <label className="cx-field-label">{ar ? "الاسم" : "Name"}</label>
        <input className="cx-field" dir="auto" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <label className="cx-field-label">{ar ? "المظهر" : "Appearance"}</label>
        <div className="cx-card"><button type="button" onClick={onAvatar}><span>{ar ? "الصورة" : "Avatar"}</span><ChevronRight size={18} /></button></div>
      </div>
    </section>
  );
}

function GroupAvatarPage({ lang, group, agents, onBack }: { lang: HubLang; group: AgentGroup; agents: AgentInfo[]; onBack: () => void }) {
  const ar = false;
  const [tab, setTab] = useState<"generate" | "upload">("generate");
  const [prompt, setPrompt] = useState("");
  const [err, setErr] = useState("");
  const pick = useRef<HTMLInputElement>(null);
  const cam = useRef<HTMLInputElement>(null);
  const onFile = async (f?: File) => {
    if (!f) return;
    setErr("");
    try { writeGroupAvatar(group.id, await fileToAvatar(f)); } catch (e) { setErr(e instanceof Error ? e.message : "Upload failed"); }
  };
  return (
    <section className="cx-sub">
      <header className="cx-sub-head"><button type="button" className="cx-circle cx-glass cx-lg" aria-label="Back" onClick={onBack}><ChevronLeft size={22} /></button><h1>{ar ? "الصورة" : "Avatar"}</h1><span className="cx-sub-right"><button type="button" className="cx-done-pill" onClick={onBack}>{ar ? "تم" : "Done"}</button></span></header>
      <div className="cx-edit">
        <div className="cx-seg"><button type="button" data-active={tab === "generate"} onClick={() => setTab("generate")}>{ar ? "توليد" : "Generate"}</button><button type="button" data-active={tab === "upload"} onClick={() => setTab("upload")}>{ar ? "رفع" : "Upload"}</button></div>
        <div className="cx-profile-avatar"><GroupAvatar group={group} agents={agents} size={64} className="cx-profile-group" /></div>
        {tab === "generate" ? (<>
          <textarea className="cx-field cx-area" dir="auto" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={ar ? "اوصف الصورة…" : "Describe your avatar..."} />
          <button type="button" className="cx-wide-btn" disabled={!prompt.trim()} onClick={() => setErr(ar ? "توليد الصور لسه مش متوصل. ارفع صورة بدلها." : "Avatar generation isn't connected yet. Upload a photo instead.")}>{ar ? "توليد" : "Generate"}</button>
        </>) : (<>
          <div className="cx-card">
            <button type="button" onClick={() => pick.current?.click()}><ImageIcon size={20} /><span>{ar ? "اختار من الصور" : "Choose from Photos"}</span><ChevronRight size={18} /></button>
            <button type="button" onClick={() => cam.current?.click()}><Camera size={20} /><span>{ar ? "صوّر" : "Take Photo"}</span><ChevronRight size={18} /></button>
          </div>
          <p className="cx-hint">{ar ? "صور لحد 25 ميجا." : "Images up to 25 MB."}</p>
          <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
          <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        </>)}
        {err && <p className="cx-hint cx-hint-err" role="alert">{err}</p>}
        <button type="button" className="cx-link-btn" onClick={() => writeGroupAvatar(group.id, null)}>{ar ? "رجّع صور الأعضاء" : "Reset to members' avatars"}</button>
      </div>
    </section>
  );
}

const filters = ["All", "Messages", "Bots", "People", "Group Chats", "Files", "Routines"] as const;
type SearchFilter = (typeof filters)[number];

export function SearchOverlay({
  lang,
  agents,
  groups,
  sessions,
  onClose,
  onBot,
  onGroup,
  onSession,
  onPeople,
}: {
  lang: HubLang;
  agents: AgentInfo[];
  groups: AgentGroup[];
  sessions: SessionInfo[];
  onClose: () => void;
  onBot: (id: string) => void;
  onGroup: (id: string) => void;
  onSession: (session: SessionInfo) => void;
  onPeople?: (threadId: string) => void;
}) {
  const ar = false;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("All");
  const q = query.trim().toLowerCase();
  const matchingAgents = useMemo(() => agents.filter((agent) => !q || `${agent.name} ${agent.description}`.toLowerCase().includes(q)), [agents, q]);
  const matchingGroups = useMemo(() => groups.filter((group) => !q || group.name.toLowerCase().includes(q)), [groups, q]);
  // B2: search message bodies, not session titles only. Title matches come
  // first; body matches follow with an excerpt of the matched message.
  const [messageMatches, setMessageMatches] = useState<{ session: SessionInfo; snippet: string }[]>([]);
  const [fileMatches, setFileMatches] = useState<{ id: string; name: string; artifact?: boolean }[]>([]);
  // People contacts and people-thread messages are searchable too (previously
  // only bots/groups/sessions were, so a contact name or a group-chat message
  // never matched).
  const [peopleMatches, setPeopleMatches] = useState<PersonInfo[]>([]);
  const [peopleMessageMatches, setPeopleMessageMatches] = useState<{ thread: ThreadSummary; snippet: string }[]>([]);
  useEffect(() => {
    // Clear stale results the moment the query changes: the list must never
    // keep showing the previous query's matches while the new search runs.
    setMessageMatches([]);
    setFileMatches([]);
    setPeopleMatches([]);
    setPeopleMessageMatches([]);
    if (!q) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user || cancelled) return;
          const db = supabase as any;
          const escaped = q.replace(/[%_\\]/g, (c) => `\\${c}`);
          const pattern = `%${escaped}%`;
          const [msgRes, docRes, artRes, people, peopleMsgs, threads] = await Promise.all([
            db.from("messages").select("conversation_id,content,created_at").eq("user_id", user.id).ilike("content", pattern).order("created_at", { ascending: false }).limit(50),
            db.from("agent_documents").select("id,name").ilike("name", pattern).order("created_at", { ascending: false }).limit(8),
            db.from("agent_artifacts").select("id,name").ilike("name", pattern).order("created_at", { ascending: false }).limit(8),
            peopleApi.search(q).catch(() => [] as PersonInfo[]),
            db.from("people_messages").select("thread_id,content,created_at").ilike("content", pattern).order("created_at", { ascending: false }).limit(20),
            peopleApi.threads().catch(() => [] as ThreadSummary[]),
          ]);
          if (cancelled) return;
          const snippetFor = (content: string) => {
            const idx = (content || "").toLowerCase().indexOf(q);
            if (idx < 0) return (content || "").slice(0, 120);
            const start = Math.max(0, idx - 40);
            const end = Math.min(content.length, idx + q.length + 80);
            return `${start > 0 ? "…" : ""}${content.slice(start, end)}${end < content.length ? "…" : ""}`;
          };
          const bySession = new Map<string, string>();
          for (const row of msgRes.data || []) {
            if (!bySession.has(row.conversation_id)) bySession.set(row.conversation_id, snippetFor(row.content));
          }
          const sessionById = new Map(sessions.map((s) => [s.id, s]));
          const titleIds = new Set(sessions.filter((s) => s.title.toLowerCase().includes(q)).map((s) => s.id));
          const bodyOnly = [...bySession.entries()]
            .filter(([id]) => !titleIds.has(id) && sessionById.has(id))
            .map(([id, snippet]) => ({ session: sessionById.get(id) as SessionInfo, snippet }));
          setMessageMatches([
            ...sessions.filter((s) => titleIds.has(s.id)).map((s) => ({ session: s, snippet: "" })),
            ...bodyOnly,
          ]);
          setFileMatches([...(docRes.data || []), ...(artRes.data || []).map((r: { id: string; name: string }) => ({ ...r, artifact: true }))].slice(0, 8));
          setPeopleMatches(people || []);
          const threadById = new Map((threads || []).map((t) => [t.id, t]));
          const byThread = new Map<string, string>();
          for (const row of peopleMsgs.data || []) {
            if (!byThread.has(row.thread_id)) byThread.set(row.thread_id, snippetFor(row.content));
          }
          setPeopleMessageMatches([...byThread.entries()]
            .filter(([id]) => threadById.has(id))
            .map(([id, snippet]) => ({ thread: threadById.get(id) as ThreadSummary, snippet })));
        } catch {
          // A failed search shows an empty state, never the previous query's results.
          if (!cancelled) { setMessageMatches([]); setFileMatches([]); setPeopleMatches([]); setPeopleMessageMatches([]); }
        }
      })();
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [q, sessions]);
  // One row per session even if the workspace list holds the same id twice.
  const shownMessages = useMemo(() => {
    const list = q ? messageMatches : sessions.map((s) => ({ session: s, snippet: "" }));
    const seen = new Set<string>();
    return list.filter(({ session }) => { if (seen.has(session.id)) return false; seen.add(session.id); return true; });
  }, [q, messageMatches, sessions]);
  const downloadFile = async (file: { id: string; name: string; artifact?: boolean }) => {
    try {
      let blob: Blob;
      if (file.artifact) {
        const artifact = await loadArtifact(file.id);
        if (!artifact) throw new Error("File unavailable");
        blob = artifact.blob;
      } else {
        const { data } = await (supabase as any).from("agent_documents").select("content,mime").eq("id", file.id).maybeSingle();
        if (!data) throw new Error("File unavailable");
        blob = new Blob([data.content || ""], { type: data.mime || "text/plain" });
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { toast.error("Could not download this file."); }
  };
  const localizedFilter = (value: SearchFilter) => ar ? ({ All: "الكل", Messages: "الرسائل", Bots: "البوتات", People: "الأشخاص", "Group Chats": "الجروبات", Files: "الملفات", Routines: "الروتينات" }[value]) : value;
  // B7: empty state is per filter — a filter with no matches says so even
  // when another filter has results (previously one global noResults).
  const visibleEmpty = Boolean(q) && (
    (filter === "All" && !matchingAgents.length && !matchingGroups.length && !shownMessages.length && !fileMatches.length && !peopleMatches.length && !peopleMessageMatches.length) ||
    (filter === "Bots" && !matchingAgents.length) ||
    (filter === "People" && !peopleMatches.length) ||
    (filter === "Group Chats" && !matchingGroups.length) ||
    (filter === "Messages" && !shownMessages.length && !peopleMessageMatches.length)
  );

  return (
    <section className="hub-search-overlay" aria-label={ar ? "بحث" : "Search"}>
      <div className="hub-search-filters" role="tablist">
        {filters.map((item) => <button type="button" role="tab" aria-selected={filter === item} data-active={filter === item} key={item} onClick={() => setFilter(item)}>{localizedFilter(item)}</button>)}
      </div>
      <div className="hub-search-results">
        {(filter === "All" || filter === "Bots") && matchingAgents.map((agent) => (
          <button type="button" className="hub-search-row" key={agent.id} onClick={() => onBot(agent.id)}><BotAvatar agent={agent} size={40} /><span><strong>{agent.name}</strong><small>{agent.description}</small></span></button>
        ))}
        {(filter === "All" || filter === "Group Chats") && matchingGroups.map((group) => (
          <button type="button" className="hub-search-row" key={group.id} onClick={() => onGroup(group.id)}><GroupAvatar group={group} agents={agents} size={34} /><span><strong>{group.name}</strong><small>{group.category}</small></span><em>{ar ? "جروب" : "Group Chat"}</em></button>
        ))}
        {(filter === "All" || filter === "Messages") && shownMessages.map(({ session, snippet }) => (
          <button type="button" className="hub-search-row" key={session.id} onClick={() => onSession(session)}><span className="hub-search-file-icon"><MessageSquareText size={20} /></span><span><strong>{session.title}</strong><small>{snippet || agents.find((agent) => agent.id === session.agentId)?.name || (groups.find((group) => group.coordinatorId === session.agentId)?.name ?? "")}</small></span><em>{ar ? "رسالة" : "Message"}</em></button>
        ))}
        {(filter === "All" || filter === "People") && peopleMatches.map((person) => (
          <button type="button" className="hub-search-row" key={person.id} onClick={() => void (async () => { try { const id = await peopleApi.openDirect(person.username || ""); onPeople?.(id); } catch { toast.error(ar ? "تعذّر فتح المحادثة" : "Could not open this chat."); } })()}><span className="hub-search-file-icon">{person.avatarUrl ? <img src={person.avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : (person.displayName || person.username || "?").charAt(0).toUpperCase()}</span><span><strong>{personLabel(person)}</strong><small>{person.username ? `@${person.username}` : ar ? "شخص" : "Person"}</small></span><em>{ar ? "شخص" : "Person"}</em></button>
        ))}
        {(filter === "All" || filter === "Messages") && peopleMessageMatches.map(({ thread, snippet }) => (
          <button type="button" className="hub-search-row" key={`people-msg-${thread.id}`} onClick={() => onPeople?.(thread.id)}><span className="hub-search-file-icon"><MessageSquareText size={20} /></span><span><strong>{thread.name || thread.members.map((m) => personLabel(m)).join(", ") || (ar ? "محادثة" : "Chat")}</strong><small>{snippet}</small></span><em>{ar ? "رسالة" : "Message"}</em></button>
        ))}
        {filter === "All" && fileMatches.map((file) => (
          <button type="button" className="hub-search-row" key={file.id} onClick={() => void downloadFile(file)}><span className="hub-search-file-icon"><FileText size={20} /></span><span><strong>{file.name}</strong><small>{ar ? "ملف — اضغط للتنزيل" : "File — tap to download"}</small></span><em>{ar ? "ملف" : "File"}</em></button>
        ))}
        {(filter === "Files" || filter === "Routines") && <ResourceList kind={filter === "Files" ? "files" : "routines"} query={query} />}
        {visibleEmpty && <EmptySearch lang={lang} query={query} />}
      </div>
      <div className="hub-search-bottom">
        <Search size={19} />
        <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "دوّر في كل حاجة" : "Search everything"} aria-label={ar ? "دوّر في كل حاجة" : "Search everything"} />
        <HubIconButton label={ar ? "قفل البحث" : "Close search"} onClick={onClose}><X size={19} /></HubIconButton>
      </div>
    </section>
  );
}
