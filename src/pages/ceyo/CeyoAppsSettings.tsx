import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Search, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { integrations as CATALOG, type Integration } from "@/lib/integrationsData";
import { disconnectIntegration, loadIntegrationConnections, startIntegrationConnection, waitForConnectionRefresh, integrationSlug, type IntegrationAccount } from "@/lib/integrationBackend";
import { IntegrationLogo } from "@/components/chat/integrations/IntegrationRow";
import { getAuthState, subscribeAuthState } from "@/lib/authStore";
import { backToPrevious } from "@/hooks/useSmartBack";
import { readPageState, writePageState } from "@/lib/pageStateCache";
import "@/styles/agent-hub.css";
import "@/styles/ceyo.css";
import "@/styles/settings-polish.css";
type Nav = (to: string) => void;
let appsCache: { ownerId: string | null; updatedAt: number; connected: Record<string, boolean>; accounts: IntegrationAccount[] } | null = null;
function Apps({ nav, appId }: { nav: Nav; appId?: string }) {
  const ownerId = getAuthState().userId;
  if (appsCache?.ownerId !== ownerId) appsCache = null;
  const [connected, setConnectedState] = useState<Record<string, boolean>>(appsCache?.connected || {});
  const [accounts, setAccountsState] = useState<IntegrationAccount[]>(appsCache?.accounts || []);
  const setConnected = (v: Record<string, boolean>) => { appsCache = { ownerId, updatedAt: Date.now(), connected: v, accounts: appsCache?.accounts || [] }; setConnectedState(v); };
  const setAccounts = (v: IntegrationAccount[]) => { appsCache = { ownerId, updatedAt: Date.now(), connected: appsCache?.connected || {}, accounts: v }; setAccountsState(v); };
  const [error, setError] = useState("");
  const [cat, setCat] = useState("All");
  const [busy, setBusy] = useState("");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(24);
  const moreRef = useRef<HTMLDivElement>(null);
  const refresh = async (): Promise<boolean> => {
    try { const state = await loadIntegrationConnections(CATALOG); setConnected(state.connectedApps); setAccounts(state.accounts); setError(""); return true; } catch (e) { setError(e instanceof Error ? e.message : "Could not load accounts"); return false; }
  };
  useEffect(() => {
    if (!appsCache || Date.now() - appsCache.updatedAt > 30_000) void refresh();
    const unsubscribe = subscribeAuthState((state) => { if (state.userId !== ownerId) appsCache = null; });
    return () => { unsubscribe(); };
  }, [ownerId]);
  const cats = useMemo(() => ["All", ...Array.from(new Set(CATALOG.map((item) => item.category)))], []);
  useEffect(() => { const saved = readPageState(ownerId, "/settings/apps"); if (saved?.category && cats.includes(saved.category)) setCat(saved.category); }, [ownerId, cats]);
  const chooseCategory = (category: string) => { setCat(category); writePageState(ownerId, "/settings/apps", { ...readPageState(ownerId, "/settings/apps"), category }); };
  const filtered = CATALOG.filter((item) => (cat === "All" || cat === "Suggested" || item.category === cat) && (!query || `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase())));
  const visible = filtered.slice(0, visibleCount);
  useEffect(() => { setVisibleCount(24); }, [cat, query]);
  useEffect(() => {
    const marker = moreRef.current;
    if (!marker || visibleCount >= filtered.length) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setVisibleCount((count) => count + 24);
    }, { root: marker.closest(".gx-apps-scroll"), rootMargin: "240px" });
    observer.observe(marker);
    return () => observer.disconnect();
  }, [visibleCount, filtered.length, appId]);
  const toggle = async (item: Integration) => {
    setBusy(item.app);
    try {
      {
        const before = accounts.filter((a) => a.app === integrationSlug(item.app) && a.status === "ACTIVE").length;
        const result = await startIntegrationConnection(item);
        if ("popup" in result && result.popup) await waitForConnectionRefresh(async () => {
          const state = await loadIntegrationConnections(CATALOG);
          setConnected(state.connectedApps); setAccounts(state.accounts);
          return state.accounts.filter((a) => a.app === integrationSlug(item.app) && a.status === "ACTIVE").length > before;
        }, result.popup);
        toast.success(`${item.name} connected`);
      }
      await refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not connect"); } finally { setBusy(""); }
  };
  const label = (item: Integration) => connected[item.app] ? "Add account" : "Connect";
  const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  // (b)+(d) Logo tile: a light background so dark marks (e.g. GitHub) stay
  // visible, with an initials tile behind the logo that shows through when
  // the logo image fails to load (IntegrationLogo renders nothing then).
  const CatalogLogo = ({ item, size, className = "gx-logo", style }: { item: Integration; size: number; className?: string; style?: React.CSSProperties }) => (
    <span className={className} style={{ background: "#fff", position: "relative", ...style }}>
      <span aria-hidden="true" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#1c1c1e", fontWeight: 700, fontSize: Math.round(size * 0.38) }}>{initialsOf(item.name)}</span>
      <IntegrationLogo item={item} size={size} />
    </span>
  );
  const button = (item: Integration, big = false) => <Button variant={big ? "neutral" : "ghost"} type="button" className={big ? "gx-connect-big" : "gx-pill"} disabled={busy === item.app} onClick={(event) => { event.stopPropagation(); void toggle(item); }}>{busy === item.app ? "…" : label(item)}</Button>;
  const detail = appId ? CATALOG.find((item) => item.app === appId) : undefined;
  const accountRow = (account: IntegrationAccount, item: Integration) => <article key={account.id} className="gx-account-row">
    <CatalogLogo item={item} size={30} className="gx-account-logo" style={{ borderRadius: 10, overflow: "hidden" }} />
    <div className="gx-account-copy"><strong dir="auto" style={{ overflowWrap: "break-word", wordBreak: "normal" }}>{account.label || item.name}</strong><span><span className="gx-account-service">{item.name}</span><span className="gx-account-status" data-active={account.status === "ACTIVE"}>{account.status === "ACTIVE" && <Check size={12} />}{account.status === "ACTIVE" ? "Connected" : account.status}</span></span></div>
    <Button variant="ghost" size="icon" title={`Disconnect ${account.label || item.name}`} aria-label={`Disconnect ${account.label || item.name}`} disabled={!!busy} onClick={() => { setBusy(item.app); void disconnectIntegration(item, account.id).then(refresh).catch((e) => toast.error(e.message)).finally(() => setBusy("")); }}><Unplug size={18} /></Button>
  </article>;
  if (detail) return <div className="gx-apps gx-sheet gx-account-detail" key={detail.id}>
    <div className="app-floating-controls"><Button variant="ghost" size="icon" className="gx-round" aria-label="Back" onClick={() => backToPrevious(() => nav("/settings/apps"))}><ChevronLeft size={22} /></Button></div>
    <div className="gx-detail"><CatalogLogo item={detail} size={64} className="gx-logo gx-logo-lg" /><h2>{detail.name}</h2><p>{detail.description}</p></div>
    {error && <p className="text-destructive p-4" role="alert">{error}</p>}
    <section className="gx-connected-accounts" aria-label="Connected accounts"><h3>Accounts</h3>{accounts.filter((a) => a.app === integrationSlug(detail.app)).map((account) => accountRow(account, detail))}{!accounts.some((a) => a.app === integrationSlug(detail.app)) && <p className="gx-account-empty">No connected accounts</p>}</section>
    <div className="gx-detail-cta">{button(detail, true)}</div>
  </div>;
  // (a) The whole card is one button that opens the detail page — the old
  // nested Connect button swallowed clicks meant for the card. Connecting
  // happens on the detail page's big button; the pill here is a label only.
  const row = (item: Integration) => <button type="button" key={item.id} className="gx-app-row ceyo-progressive-row" style={{ width: "100%", border: 0, background: "transparent", color: "inherit", font: "inherit", textAlign: "start" }} onClick={() => nav(`/settings/apps/${encodeURIComponent(item.app)}`)}>
    <CatalogLogo item={item} size={30} />
    <span className="gx-app-copy"><strong style={{ overflowWrap: "break-word", wordBreak: "normal", whiteSpace: "normal" }}>{item.name}</strong><small>{item.description}</small></span>
    <span className="gx-pill" aria-hidden="true">{busy === item.app ? "…" : label(item)}</span>
  </button>;
  return <div className="gx-apps">
    <div className="gx-apps-head app-floating-controls"><Button variant="ghost" size="icon" className="gx-round" aria-label="Back" onClick={() => backToPrevious(() => nav("/settings"))}><ChevronLeft size={24} /></Button></div>
    <h1 className="app-page-title gx-apps-title">Connect apps</h1>
    <div className="gx-chips">{cats.map((category) => <Button variant="ghost" key={category} data-active={cat === category || (category === "All" && cat === "Suggested")} onClick={() => chooseCategory(category)}>{category}</Button>)}</div>
    <div className="gx-apps-scroll">
      {error && <p className="text-destructive p-4" role="alert">{error}</p>}
      {!query && cat === "All" && accounts.length > 0 && <section className="gx-connected-accounts" aria-label="Connected accounts"><h3>Your accounts</h3>{accounts.map((account) => { const item = CATALOG.find((entry) => integrationSlug(entry.app) === account.app); return item ? accountRow(account, item) : null; })}</section>}
      {cat === "All" || cat === "Suggested" ? <>
        {!query && <><h3 className="gx-sec">For You <ChevronRight size={18} /></h3>{visible.slice(0, 4).map(row)}<h3 className="gx-sec">Featured plugins <ChevronRight size={18} /></h3></>}
        {(query ? visible : visible.slice(4)).map(row)}
      </> : visible.map(row)}
      {visibleCount < filtered.length && <div ref={moreRef}><Button variant="ghost" onClick={() => setVisibleCount((count) => count + 24)}>More apps</Button></div>}
    </div>
    <div className="gx-bottom-search"><Search size={20} /><input aria-label="Search apps" placeholder="Search across apps and skills" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
  </div>;
}

export default function CeyoAppsSettings() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const sub = pathname.split("/")[3];
  return <Apps nav={(to) => navigate(to)} appId={sub ? decodeURIComponent(sub) : undefined} />;
}
