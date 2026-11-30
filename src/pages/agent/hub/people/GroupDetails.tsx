import { useEffect, useRef, useState } from "react";
import { AtSign, Camera, Check, ChevronLeft, ChevronRight, Copy, Pencil, Link2, Share2, ShieldCheck, UserMinus, UserRoundPlus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BotAvatar } from "../HubParts";
import type { AgentColor } from "@/lib/agentsky/client";
import { toAvatar } from "@/lib/profile/avatar";
import { userErrorText } from "@/lib/errors";
import { askConfirm } from "@/components/common/CeyoConfirm";
import { normalizeUsername, peopleApi, personLabel, type PeopleThread, type PersonInfo, type ThreadBot, type InvitePreview } from "@/lib/people/peopleApi";
import { clearGroupInvite, pendingGroupInvite, pendingGroupUsername } from "@/lib/people/inviteState";

export function GroupDetails({ thread, members, bots, requests, userId, onClose, onSaved, onPerson, onAdd }: {
  thread: PeopleThread; members: PersonInfo[]; bots: ThreadBot[]; requests: PersonInfo[]; userId: string;
  onClose: () => void; onSaved: () => void; onPerson: (p: PersonInfo) => void; onAdd: () => void;
}) {
  const owner = thread.created_by === userId;
  const canManage = owner || members.some((person) => person.id === userId && person.role === "admin");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(thread.name || "");
  const [photo, setPhoto] = useState(thread.avatar_url);
  const [username, setUsername] = useState(thread.username || "");
  const [savedUsername, setSavedUsername] = useState(thread.username || "");
  const [addLocked, setAddLocked] = useState(Boolean(thread.add_members_locked));
  const [joinApproval, setJoinApproval] = useState(Boolean(thread.join_requires_approval));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const publicLink = savedUsername ? `${window.location.origin}/g/${savedUsername}` : "";
  const cancelEdit = () => { setName(thread.name || ""); setPhoto(thread.avatar_url); setUsername(savedUsername); setAddLocked(Boolean(thread.add_members_locked)); setJoinApproval(Boolean(thread.join_requires_approval)); setError(""); setEditing(false); };
  const dirty = name.trim() !== (thread.name || "") || photo !== thread.avatar_url || normalizeUsername(username) !== (thread.username || "") || addLocked !== Boolean(thread.add_members_locked) || joinApproval !== Boolean(thread.join_requires_approval);
  useEffect(() => { const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { if (editing) cancelEdit(); else onClose(); } }; window.addEventListener("keydown", escape); return () => window.removeEventListener("keydown", escape); }, [onClose, editing, thread, savedUsername]);
  const run = async (action: () => Promise<void>) => { setBusy(true); setError(""); try { await action(); } catch (e) { setError(userErrorText(e)); } finally { setBusy(false); } };
  const save = () => void run(async () => {
    const normalized = normalizeUsername(username);
    await peopleApi.saveGroupControls(thread.id, name, photo, normalized, addLocked, joinApproval);
    setUsername(normalized); setSavedUsername(normalized); onSaved(); setEditing(false);
  });
  const copyLink = () => void run(async () => { await navigator.clipboard.writeText(publicLink); setCopied(true); });
  const shareLink = () => void run(async () => { if (navigator.share) await navigator.share({ title: name, url: publicLink }); else { await navigator.clipboard.writeText(publicLink); setCopied(true); } });
  const removePerson = (person: PersonInfo) => void run(async () => {
    if (!await askConfirm({ title: `Remove ${personLabel(person)}?`, body: "They will lose access to this group.", confirm: "Remove", danger: true })) return;
    await peopleApi.removeMember(thread.id, person.id); onSaved();
  });
  const removeBot = (bot: ThreadBot) => void run(async () => {
    if (!await askConfirm({ title: `Remove ${bot.name}?`, body: "This bot will stop receiving new group messages.", confirm: "Remove", danger: true })) return;
    await peopleApi.removeBot(thread.id, bot.id); onSaved();
  });
  return <>
    <div className="cx-sheet-scrim" onPointerDown={onClose} />
    <section className="pp-group-details pp-bot-profile-style" role="dialog" aria-modal="true" aria-label={editing ? "Edit group" : "Group information"}>
      <div className="pp-detail-head app-floating-controls">
        <Button variant="ghost" size="icon" className="pp-detail-icon" aria-label={editing ? "Back to group profile" : "Close group information"} onClick={editing ? cancelEdit : onClose}><ChevronLeft size={22} /></Button>
        <span className="pp-detail-head-spacer" />
        {editing && owner && dirty ? <Button variant="ghost" className="pp-detail-save" aria-label="Save group information" disabled={busy || !name.trim()} onClick={save}><Check size={16} />Save</Button> : !editing && canManage ? <Button variant="ghost" size="icon" className="pp-detail-icon" aria-label="Edit group" title="Edit group" onClick={() => setEditing(true)}><Pencil size={18} /></Button> : <span className="pp-detail-head-spacer" />}
      </div>
      {editing && <h2 className="app-page-title">Edit group</h2>}

      <div className="pp-group-identity">
        <Button variant="ghost" className="pp-group-photo" aria-label="Change group photo" disabled={!editing || !owner || busy} onClick={() => file.current?.click()}>{photo ? <img src={photo} alt="Group" /> : <Users size={38} />}{editing && owner && <span className="pp-camera"><Camera size={15} /></span>}</Button>
        <input hidden type="file" accept="image/jpeg,image/png,image/webp" ref={file} onChange={(e) => { const selected = e.target.files?.[0]; e.target.value = ""; if (selected) void run(async () => { if (selected.size > 10 * 1024 * 1024) throw new Error("Choose a photo smaller than 10 MB"); setPhoto(await toAvatar(selected)); }); }} />
        {editing && owner ? <input className="pp-group-name" aria-label="Group name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /> : <h3 dir="auto">{name}</h3>}
        {editing && owner && photo && <Button variant="link" size="sm" className="pp-remove-photo" onClick={() => setPhoto(null)}>Remove photo</Button>}
      </div>

      {error && <p className="pp-error" role="alert">{error}</p>}

      {(editing && owner || publicLink) && <section className="pp-group-section" aria-labelledby="pp-public-title">
        <h3 id="pp-public-title">Public group</h3>
        <div className="pp-group-card pp-public-card">
          {editing && owner && <label className="pp-username-field"><AtSign size={18} /><input aria-label="Public group username" value={username} onChange={(e) => { setUsername(normalizeUsername(e.target.value)); setCopied(false); }} placeholder="group_username" autoCapitalize="none" autoCorrect="off" maxLength={20} /></label>}
          {publicLink ? <div className="pp-public-link"><span className="pp-row-icon"><Link2 size={19} /></span><a href={`/g/${savedUsername}`} className="pp-short-link" aria-label="Public group link" title={publicLink}>@{savedUsername}</a><Button variant="ghost" size="icon" aria-label="Copy public group link" disabled={busy} onClick={copyLink}>{copied ? <Check size={18} /> : <Copy size={18} />}</Button><Button variant="ghost" size="icon" aria-label="Share public group link" disabled={busy} onClick={shareLink}><Share2 size={18} /></Button></div> : <p className="pp-control-note">Choose a username to create a public link.</p>}
          {editing && owner && <div className="pp-group-controls">
            <button type="button" className="pp-control-row" role="switch" aria-checked={addLocked} onClick={() => setAddLocked((value) => !value)}><span><strong>Only admins can add members</strong></span><i data-on={addLocked} aria-hidden="true" /></button>
            <button type="button" className="pp-control-row" role="switch" aria-checked={joinApproval} onClick={() => setJoinApproval((value) => !value)}><span><strong>Approve new members</strong></span><i data-on={joinApproval} aria-hidden="true" /></button>
          </div>}
        </div>
      </section>}

      {editing && canManage && requests.length > 0 && <section className="pp-group-section" aria-labelledby="pp-requests-title">
        <div className="pp-section-heading"><h3 id="pp-requests-title">Join requests</h3><span>{requests.length}</span></div>
        <div className="pp-group-card pp-request-list">{requests.map((person) => <div className="pp-request-row" key={person.id}><span className="pp-member-photo">{person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : personLabel(person).slice(0, 1)}</span><span><strong>{personLabel(person)}</strong><small>{person.username ? `@${person.username}` : "Wants to join"}</small></span><Button variant="ghost" size="sm" disabled={busy} onClick={() => void run(async () => { await peopleApi.reviewJoinRequest(thread.id, person.id, false); onSaved(); })}>Decline</Button><Button variant="ghost" size="sm" className="pp-request-accept" disabled={busy} onClick={() => void run(async () => { await peopleApi.reviewJoinRequest(thread.id, person.id, true); onSaved(); })}>Accept</Button></div>)}</div>
      </section>}

      <section className="pp-group-section" aria-labelledby="pp-members-title">
        <div className="pp-section-heading"><h3 id="pp-members-title">Members</h3><span>{members.length + bots.length}</span></div>
        {editing && (!addLocked || canManage) && <Button variant="ghost" type="button" className="pp-group-action pp-add-member" disabled={busy} onClick={onAdd}><span className="pp-row-icon"><UserRoundPlus size={20} /></span><span className="pp-row-copy"><strong>Add people or bots</strong></span><ChevronRight size={18} /></Button>}
        <div className="pp-group-card pp-member-card">
          <div className="pp-results">{members.map((person) => <div className="pp-result pp-member-row" key={person.id}>
            <button type="button" className="pp-member-open" onClick={() => onPerson(person)}><span className="pp-member-photo">{person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : personLabel(person).slice(0, 1)}</span><span><strong dir="auto">{person.id === userId ? "You" : personLabel(person)}</strong><small>{[person.username ? `@${person.username}` : "", person.id === thread.created_by ? "Owner" : person.role === "admin" ? "Admin" : "Member"].filter(Boolean).join(" · ")}</small></span></button>
            <span className="pp-member-actions">
              {editing && owner && person.id !== thread.created_by && <button type="button" aria-label={`${person.role === "admin" ? "Remove admin" : "Make admin"}: ${personLabel(person)}`} disabled={busy} onClick={() => void run(async () => { await peopleApi.setMemberRole(thread.id, person.id, person.role === "admin" ? "member" : "admin"); onSaved(); })}><ShieldCheck size={18} /></button>}
              {editing && canManage && person.id !== thread.created_by && person.id !== userId && (owner || person.role !== "admin") && <button type="button" className="pp-remove-action" aria-label={`Remove ${personLabel(person)}`} disabled={busy} onClick={() => removePerson(person)}><UserMinus size={18} /></button>}
            </span>
          </div>)}{bots.map((bot) => {
            const storedColor = bot.look?.color;
            const color = (["aurora", "ocean", "ember", "mint", "sun", "rose", "mono"] as string[]).includes(storedColor) ? storedColor as AgentColor : "mono";
            const look = bot.look && typeof bot.look.shape === "string" && typeof bot.look.hex === "string" ? { shape: bot.look.shape, hex: bot.look.hex } : undefined;
            return <div className="pp-result pp-member-row" key={bot.id}><span className="pp-member-open"><span className="pp-member-photo pp-member-bot"><BotAvatar agent={{ id: bot.id, name: bot.name, color, isDefault: false }} look={look} size={36} /></span><span><strong>{bot.name}</strong><small>Bot</small></span></span><span className="pp-member-actions">{editing && canManage && <button type="button" className="pp-remove-action" aria-label={`Remove ${bot.name}`} disabled={busy} onClick={() => removeBot(bot)}><UserMinus size={18} /></button>}</span></div>;
          })}</div>
        </div>
      </section>
    </section>
  </>;
}

export function PendingGroupInvitation({ onJoined }: { onJoined: (id: string) => void }) {
  const [target, setTarget] = useState<{ kind: "token" | "username"; value: string } | null>(null);
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const token = pendingGroupInvite(); const username = pendingGroupUsername();
    const next = token ? { kind: "token" as const, value: token } : username ? { kind: "username" as const, value: username } : null;
    setTarget(next); if (!next) { setLoading(false); return; }
    let alive = true;
    const request = next.kind === "token" ? peopleApi.previewInvite(next.value) : peopleApi.previewPublicGroup(next.value);
    void request.then((p) => { if (alive) { setPreview(p); if (!p) setError("This group link is no longer available."); } }).catch((e) => alive && setError(userErrorText(e))).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);
  const close = () => { clearGroupInvite(); setTarget(null); };
  const join = async () => {
    if (!target) return;
    setBusy(true); setError("");
    try {
      if (target.kind === "token") {
        const id = await peopleApi.joinInvite(target.value); close(); window.dispatchEvent(new Event("ceyo-people-changed")); onJoined(id);
      } else {
        const result = await peopleApi.joinPublicGroup(target.value);
        if (result.status === "pending") { setPreview((current) => current ? { ...current, requestStatus: "pending" } : current); return; }
        close(); window.dispatchEvent(new Event("ceyo-people-changed")); onJoined(result.threadId);
      }
    } catch (e) { setError(userErrorText(e)); } finally { setBusy(false); }
  };
  if (!target) return null;
  const requestPending = preview?.requestStatus === "pending";
  return <><div className="cx-sheet-scrim" onPointerDown={() => !busy && close()} /><section className="pp-invite-dialog" role="dialog" aria-modal="true" aria-label="Group invitation"><Button variant="ghost" size="icon" className="pp-invite-close" aria-label="Close invitation" onClick={close} disabled={busy}><X /></Button>{preview?.avatarUrl ? <img className="pp-invite-photo" src={preview.avatarUrl} alt="Group" /> : <Users size={48} />}<h2 dir="auto">{preview?.name || "Group invitation"}</h2>{loading ? <p role="status">Loading group…</p> : <>{preview && <><p className="pp-muted">{preview.memberCount} members</p>{preview.description && <p dir="auto">{preview.description}</p>}</>}{error && <p className="pp-error" role="alert">{error}</p>}{requestPending && <p className="pp-muted">The owner or an admin will review your request.</p>}<Button disabled={busy || !preview || requestPending} onClick={() => void join()}>{requestPending ? "Request sent" : preview?.isMember ? "Open group" : preview?.requiresApproval ? "Request to join" : "Join group"}</Button></>}</section></>;
}
