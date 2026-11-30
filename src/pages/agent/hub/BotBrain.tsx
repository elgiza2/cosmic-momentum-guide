/** Bot profile sub-pages: the per-bot memory bank and the skills page (built-in + custom skills). */
import { useEffect, useMemo, useState } from "react";
import { Brain, Pencil, Plus, Search, Sparkle, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BOT_SKILLS, skillsOff } from "@/lib/ceyo/botSkills";
import { useUserLang } from "@/lib/authI18n";
import "@/styles/bot-brain.css";

const db = supabase as unknown as { from: (t: string) => any };
const userId = async () => (await supabase.auth.getUser()).data.user?.id ?? null;

/* ---------------- Memory ---------------- */
type Memory = { id: string; content: string; bot_id: string | null; kind: string };
const KINDS = ["fact", "preference", "person", "task"] as const;
const KIND_LABEL: Record<string, [string, string]> = {
  fact: ["Facts", "معلومات"], preference: ["Preferences", "تفضيلات"], person: ["People", "أشخاص"], task: ["Tasks & plans", "مهام وخطط"],
};
const kindOf = (k: string) => (KINDS as readonly string[]).includes(k) ? k : "fact";

export function MemoryBank({ botId }: { botId: string }) {
  const ar = useUserLang().startsWith("ar");
  const L = (en: string, a: string) => (ar ? a : en);
  const [items, setItems] = useState<Memory[] | null>(null);
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<{ id?: string; content: string; kind: string; onlyThis: boolean } | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    const { data, error: e } = await db.from("agent_memories").select("id,content,bot_id,kind").or(`bot_id.is.null,bot_id.eq.${botId}`).order("created_at", { ascending: false }).limit(300);
    if (e) setError(e.message); else setItems(data || []);
  };
  useEffect(() => { void load(); }, [botId]);
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = (items || []).filter((m) => !term || m.content.toLowerCase().includes(term));
    return KINDS.map((k) => ({ k, rows: list.filter((m) => kindOf(m.kind) === k) })).filter((g) => g.rows.length);
  }, [items, q]);
  const save = async () => {
    if (!draft) return;
    const content = draft.content.trim().slice(0, 5000);
    if (!content) return;
    setError("");
    const row = { content, kind: draft.kind, bot_id: draft.onlyThis ? botId : null };
    const res = draft.id
      ? await db.from("agent_memories").update(row).eq("id", draft.id)
      : await db.from("agent_memories").insert({ ...row, user_id: await userId() });
    if (res.error) { setError(res.error.message); return; }
    setDraft(null); void load();
  };
  const remove = async (id: string) => {
    setItems((c) => c?.filter((m) => m.id !== id) || c);
    const { error: e } = await db.from("agent_memories").delete().eq("id", id);
    if (e) { setError(e.message); void load(); }
  };
  return (
    <div className="bb-page">
      <div className="bb-toolbar">
        <label className="bb-search"><Search size={16} /><input dir="auto" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Search memories", "دوّر في الذاكرة")} aria-label={L("Search memories", "دوّر في الذاكرة")} /></label>
        <button type="button" className="bb-primary" onClick={() => setDraft({ content: "", kind: "fact", onlyThis: true })}><Plus size={16} />{L("Add", "إضافة")}</button>
      </div>
      {error && <p className="bb-error" role="alert">{error}</p>}
      {draft && (
        <div className="bb-card bb-editor">
          <textarea dir="auto" rows={3} maxLength={5000} autoFocus value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} placeholder={L("Something the bot should remember…", "حاجة البوت يفتكرها…")} aria-label={L("Memory", "الذاكرة")} />
          <div className="bb-chips" role="radiogroup" aria-label={L("Type", "النوع")}>
            {KINDS.map((k) => <button key={k} type="button" role="radio" aria-checked={draft.kind === k} data-on={draft.kind === k} onClick={() => setDraft({ ...draft, kind: k })}>{L(...KIND_LABEL[k])}</button>)}
          </div>
          <label className="bb-check"><input type="checkbox" checked={draft.onlyThis} onChange={(e) => setDraft({ ...draft, onlyThis: e.target.checked })} />{L("Only this bot", "البوت ده بس")}</label>
          <div className="bb-actions">
            <button type="button" className="bb-ghost" onClick={() => setDraft(null)}>{L("Cancel", "إلغاء")}</button>
            <button type="button" className="bb-primary" disabled={!draft.content.trim()} onClick={() => void save()}>{L("Save", "حفظ")}</button>
          </div>
        </div>
      )}
      {items === null ? <div className="bb-skeleton" aria-label={L("Loading", "بيحمّل")} /> : groups.length === 0 ? (
        <div className="bb-empty"><Brain size={28} /><strong>{q ? L("No matches", "مفيش نتايج") : L("No memories yet", "لسه مفيش ذكريات")}</strong><p>{q ? L("Try another word.", "جرّب كلمة تانية.") : L("Ask the bot to remember something, or add it here.", "قول للبوت يفتكر حاجة، أو ضيفها هنا.")}</p></div>
      ) : groups.map((g) => (
        <section key={g.k} className="bb-group">
          <h3>{L(...KIND_LABEL[g.k])}<span>{g.rows.length}</span></h3>
          <div className="bb-card bb-list">{g.rows.map((m) => (
            <div key={m.id} className="bb-item">
              <div className="bb-item-text"><p dir="auto">{m.content}</p><small>{m.bot_id ? L("This bot", "البوت ده") : L("All bots", "كل البوتات")}</small></div>
              <button type="button" className="bb-icon" aria-label={L("Edit memory", "تعديل")} onClick={() => setDraft({ id: m.id, content: m.content, kind: kindOf(m.kind), onlyThis: Boolean(m.bot_id) })}><Pencil size={16} /></button>
              <button type="button" className="bb-icon" aria-label={L("Delete memory", "حذف")} onClick={() => void remove(m.id)}><Trash2 size={16} /></button>
            </div>
          ))}</div>
        </section>
      ))}
    </div>
  );
}

/* ---------------- Skills ---------------- */
type Custom = { id: string; name: string; description: string; instructions: string; enabled: boolean };
type SkillDraft = { id?: string; name: string; description: string; instructions: string };

export function SkillsList({ botId }: { botId: string }) {
  const ar = useUserLang().startsWith("ar");
  const L = (en: string, a: string) => (ar ? a : en);
  const [look, setLook] = useState<Record<string, unknown> | null>(null);
  const [custom, setCustom] = useState<Custom[] | null>(null);
  const [draft, setDraft] = useState<SkillDraft | null>(null);
  const [error, setError] = useState("");
  const loadCustom = async () => {
    const { data, error: e } = await db.from("bot_skills").select("id,name,description,instructions,enabled").eq("bot_id", botId).order("created_at");
    if (e) setError(e.message); else setCustom(data || []);
  };
  useEffect(() => {
    void db.from("bots").select("look").eq("id", botId).maybeSingle().then(({ data, error: e }: any) => { if (e) setError(e.message); else setLook((data?.look as Record<string, unknown>) || {}); });
    void loadCustom();
  }, [botId]);
  const off = skillsOff(look);
  const toggleBuiltIn = async (id: string) => {
    if (!look) return;
    const next = { ...look, skillsOff: off.includes(id) ? off.filter((x) => x !== id) : [...off, id] };
    setLook(next);
    const { error: e } = await db.from("bots").update({ look: next }).eq("id", botId);
    if (e) { setError(e.message); setLook(look); }
  };
  const toggleCustom = async (s: Custom) => {
    setCustom((c) => c?.map((x) => x.id === s.id ? { ...x, enabled: !s.enabled } : x) || c);
    const { error: e } = await db.from("bot_skills").update({ enabled: !s.enabled }).eq("id", s.id);
    if (e) { setError(e.message); void loadCustom(); }
  };
  const save = async () => {
    if (!draft) return;
    const row = { name: draft.name.trim().slice(0, 80), description: draft.description.trim().slice(0, 500), instructions: draft.instructions.trim().slice(0, 4000) };
    if (!row.name || !row.instructions) return;
    setError("");
    const res = draft.id
      ? await db.from("bot_skills").update(row).eq("id", draft.id)
      : await db.from("bot_skills").insert({ ...row, bot_id: botId, user_id: await userId() });
    if (res.error) { setError(res.error.message); return; }
    setDraft(null); void loadCustom();
  };
  const remove = async (id: string) => {
    setCustom((c) => c?.filter((x) => x.id !== id) || c);
    const { error: e } = await db.from("bot_skills").delete().eq("id", id);
    if (e) { setError(e.message); void loadCustom(); }
  };
  const Switch = ({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="bb-switch" data-on={on} disabled={disabled} onClick={onClick}><i /></button>
  );
  return (
    <div className="bb-page">
      {error && <p className="bb-error" role="alert">{error}</p>}
      <section className="bb-group">
        <h3>{L("Your skills", "مهاراتك")}<span>{custom?.length ?? 0}</span></h3>
        {draft ? (
          <div className="bb-card bb-editor">
            <label className="bb-field"><span>{L("Name", "الاسم")}</span><input dir="auto" maxLength={80} autoFocus value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={L("e.g. Weekly report", "مثلًا: تقرير أسبوعي")} /></label>
            <label className="bb-field"><span>{L("When to use", "تستخدم إمتى")}</span><input dir="auto" maxLength={500} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder={L("When I ask for a summary of my week", "لما أطلب ملخص الأسبوع")} /></label>
            <label className="bb-field"><span>{L("Instructions", "التعليمات")}</span><textarea dir="auto" rows={5} maxLength={4000} value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} placeholder={L("Step by step, what the bot should do…", "خطوة بخطوة، البوت يعمل إيه…")} /></label>
            <div className="bb-actions">
              <button type="button" className="bb-ghost" onClick={() => setDraft(null)}><X size={16} />{L("Cancel", "إلغاء")}</button>
              <button type="button" className="bb-primary" disabled={!draft.name.trim() || !draft.instructions.trim()} onClick={() => void save()}>{L("Save skill", "حفظ المهارة")}</button>
            </div>
          </div>
        ) : (
          <button type="button" className="bb-add" onClick={() => setDraft({ name: "", description: "", instructions: "" })}><Plus size={18} />{L("Add a custom skill", "ضيف مهارة جديدة")}</button>
        )}
        {custom === null ? <div className="bb-skeleton" /> : custom.length === 0 ? (
          !draft && <div className="bb-empty bb-empty-sm"><Sparkle size={24} /><p>{L("Teach the bot something new: give it a name, when to use it and the steps.", "علّم البوت حاجة جديدة: اسم، إمتى يستخدمها، والخطوات.")}</p></div>
        ) : (
          <div className="bb-card bb-list">{custom.map((s) => (
            <div key={s.id} className="bb-item" data-off={!s.enabled || undefined}>
              <div className="bb-item-text"><strong dir="auto">{s.name}</strong>{s.description && <small dir="auto">{s.description}</small>}</div>
              <button type="button" className="bb-icon" aria-label={L("Edit skill", "تعديل")} onClick={() => setDraft({ id: s.id, name: s.name, description: s.description, instructions: s.instructions })}><Pencil size={16} /></button>
              <button type="button" className="bb-icon" aria-label={L("Delete skill", "حذف")} onClick={() => void remove(s.id)}><Trash2 size={16} /></button>
              <Switch on={s.enabled} label={s.name} onClick={() => void toggleCustom(s)} />
            </div>
          ))}</div>
        )}
      </section>
      <section className="bb-group">
        <h3>{L("Built-in skills", "مهارات أساسية")}<span>{BOT_SKILLS.length - off.length}/{BOT_SKILLS.length}</span></h3>
        <div className="bb-card bb-list">{BOT_SKILLS.map((s) => {
          const on = !off.includes(s.id);
          return (
            <div key={s.id} className="bb-item" data-off={!on || undefined}>
              <div className="bb-item-text"><strong>{ar ? s.nameAr : s.name}</strong><small>{s.description}</small></div>
              <Switch on={on} label={s.name} disabled={!look} onClick={() => void toggleBuiltIn(s.id)} />
            </div>
          );
        })}</div>
      </section>
    </div>
  );
}
