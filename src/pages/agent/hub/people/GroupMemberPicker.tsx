import { useEffect, useState } from "react";
import { Check, Search, UserRoundPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AgentInfo } from "@/lib/agentsky/client";
import { normalizeUsername, peopleApi, personLabel, type PersonInfo, type ThreadBot } from "@/lib/people/peopleApi";
import { BotAvatar } from "../HubParts";

type Props = {
  agents: AgentInfo[];
  members: PersonInfo[];
  bots: ThreadBot[];
  addingAll: boolean;
  onAddPerson: (person: PersonInfo) => Promise<void>;
  onAddBot: (id: string) => Promise<void>;
  onAddAll: () => void;
};

export function GroupMemberPicker({ agents, members, bots, addingAll, onAddPerson, onAddBot, onAddAll }: Props) {
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<PersonInfo[]>([]);
  const [pending, setPending] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    const term = normalizeUsername(query);
    setPeople([]); setError("");
    if (term.length < 2) { setSearching(false); return; }
    setSearching(true);
    const timer = window.setTimeout(() => {
      void peopleApi.search(term).then((list) => { if (alive) setPeople(list); }).catch(() => { if (alive) setError("Could not search people. Try again."); }).finally(() => { if (alive) setSearching(false); });
    }, 220);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [query]);
  const shownBots = agents.filter((agent) => agent.name.toLowerCase().includes(query.trim().toLowerCase()));
  const available = agents.filter((agent) => !bots.some((bot) => bot.id === agent.id));
  const add = async (id: string, action: () => Promise<void>) => {
    setPending(id);
    try { await action(); } finally { setPending(""); }
  };
  return <div className="pp-unified-picker">
    <label className="pp-field"><Search size={18} /><input aria-label="Search people and bots" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people or bots" autoCapitalize="none" autoCorrect="off" /></label>
    <div className="pp-add-all"><span>{available.length ? `${available.length} bots available` : "All bots already added"}</span><Button variant="ghost" size="sm" disabled={!available.length || addingAll || !!pending} onClick={onAddAll}><UserRoundPlus size={17} />{addingAll ? "Adding…" : "Add all bots"}</Button></div>
    {searching && <p className="pp-muted" role="status">Searching…</p>}
    {error && <p className="pp-error" role="alert">{error}</p>}
    <div className="pp-results">
      {people.map((person) => {
        const already = members.some((member) => member.id === person.id);
        return <Button variant="ghost" className="pp-result" key={`person-${person.id}`} disabled={already || addingAll || !!pending} onClick={() => void add(person.id, () => onAddPerson(person))}>
          <span className="pp-member-photo">{person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : personLabel(person).slice(0, 1)}</span>
          <span className="pp-picker-copy"><strong>{personLabel(person)}</strong><small>{already ? "Already in group" : `@${person.username ?? ""}`}</small></span><span className="pp-picker-kind">Person</span><span className="pp-check" data-on={already}>{already && <Check size={14} />}</span>
        </Button>;
      })}
      {shownBots.map((agent) => {
        const already = bots.some((bot) => bot.id === agent.id);
        return <Button variant="ghost" className="pp-result" key={`bot-${agent.id}`} disabled={already || addingAll || !!pending} onClick={() => void add(agent.id, () => onAddBot(agent.id))}>
          <BotAvatar agent={agent} size={38} /><span className="pp-picker-copy"><strong>{agent.name}</strong><small>{already ? "Already in group" : agent.description}</small></span><span className="pp-picker-kind">Bot</span><span className="pp-check" data-on={already}>{already && <Check size={14} />}</span>
        </Button>;
      })}
    </div>
    {!searching && query.trim() && !people.length && !shownBots.length && !error && <p className="pp-muted">No matching people or bots.</p>}
  </div>;
}