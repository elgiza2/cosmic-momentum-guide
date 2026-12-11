import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Globe, Loader2, X } from "lucide-react";
import { IntegrationLogo } from "@/components/chat/integrations/IntegrationRow";
import { integrations, type Integration } from "@/lib/integrationsData";
import { integrationApproval, integrationApprovalStatus } from "@/lib/ceyo/integrations.functions";

const human = (slug: string, app: string) => slug.replace(new RegExp(`^${app}_`, "i"), "").replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
const findApp = (app: string): Integration => {
  const key = app.toLowerCase().replace(/[\s_-]+/g, "");
  return integrations.find((i) => [i.id, i.app, i.name].some((v) => (v || "").toLowerCase().replace(/[\s_-]+/g, "") === key)) || ({ id: key, app: key, name: app, domain: `${key}.com`, description: "" } as unknown as Integration);
};

/** Clean approval for a connected-app action: app icon, plain description, Allow / Always allow / Decline. */
export function IntegrationApprovalCard({ data, onDone, onApproved, ar = false }: { data: Record<string, any>; onDone: () => void; onApproved?: (summary: string) => void; ar?: boolean }) {
  const [status, setStatus] = useState("pending");
  const [error, setError] = useState("");
  const approve = useServerFn(integrationApproval);
  const read = useServerFn(integrationApprovalStatus);
  useEffect(() => { void read({ data: { id: String(data.id) } }).then((r) => setStatus(r.status)).catch(() => {}); }, [data.id, read]);
  const item = findApp(String(data.app || "app"));
  // Site actions (browser/http/webhook gate) carry a host instead of an app:
  // same card shell and claim flow, labelled by site, Always allow per site.
  const site = typeof data.host === "string" && data.host ? data.host : null;
  const name = site || item.name;
  const action = site ? String(data.action || data.description || "") : human(String(data.action || ""), item.app);
  const description = typeof data.description === "string" ? data.description : action;
  const decide = async (approved: boolean, always = false) => {
    setStatus("running"); setError("");
    try {
      const result = await approve({ data: { id: String(data.id), approved, always } });
      setStatus(result.status); onDone();
      if (approved && result.status === "completed") onApproved?.(ar ? `وافقت على "${action}" في ${name} واتنفذت. كمّل الشغل من الخطوة اللي وقفت عندها بالظبط، من غير ما تعيد اللي خلص.` : `I approved "${action}" on ${name} and it ran. Continue from the exact step you stopped at without redoing finished steps.`);
    } catch { setStatus("failed"); setError(ar ? "التنفيذ ما كملش؛ راجع النتيجة قبل المحاولة تاني." : "The action did not finish. Check its result before trying again."); }
  };
  // Style only: the shared in-chat card shell (ag-card). Approval logic below is untouched.
  const statusKey = status === "completed" ? "done" : status === "rejected" ? "declined" : status;
  if (status === "completed" || status === "rejected") return (
    <div className="ag-card ag-fade-in max-w-[560px]" dir="auto" aria-label={status === "completed" ? (ar ? "تمت الموافقة" : "Approved") : (ar ? "مرفوض" : "Declined")}>
      <div className="flex items-center gap-3 p-4">
        <span className="cx-app-logo">{site ? <Globe size={24} /> : <IntegrationLogo item={item} size={24} />}</span>
        <b className="min-w-0 flex-1 truncate">{name}</b>
        <span className="ag-status !mt-0" data-status={statusKey}>{status === "completed" ? <><Check size={14} />{ar ? "تمت الموافقة" : "Approved"}</> : (ar ? "مرفوض" : "Declined")}</span>
      </div>
    </div>
  );
  return (
    <div className="ag-card ag-fade-in max-w-[560px]" dir="auto">
      <div className="ag-card__head">
        <span className="cx-app-logo">{site ? <Globe size={36} /> : <IntegrationLogo item={item} size={36} />}</span>
        <div className="min-w-0">
          <div>{name}</div>
          <div className="text-[12.5px] font-normal text-[color:var(--ag-muted)]">{ar ? "محتاج موافقتك" : "Needs your approval"}</div>
        </div>
      </div>
      <div className="ag-card__body space-y-3">
        <p className="leading-relaxed">{description}</p>
        {status === "pending" ? (
          <div className="ag-card__actions">
            <button type="button" className="ag-btn ag-btn--primary" onClick={() => void decide(true)}><Check size={15} />{ar ? "موافق" : "Allow"}</button>
            <button type="button" className="ag-btn ag-btn--ghost" onClick={() => void decide(true, true)}>{ar ? `موافق دايماً لـ ${name}` : `Always allow ${name}`}</button>
            <button type="button" className="ag-btn ag-btn--ghost" onClick={() => void decide(false)}><X size={15} />{ar ? "لأ" : "Decline"}</button>
          </div>
        ) : (
          <p className="ag-status" role="status" data-status={statusKey}>
            {status === "running" ? <><Loader2 size={14} className="animate-spin" />{ar ? "بينفّذ…" : "Working…"}</> : status === "completed" ? <><Check size={14} />{ar ? "اتنفذت" : "Done"}</> : status === "rejected" ? (ar ? "اترفضت" : "Declined") : (ar ? "ما نجحتش" : "Failed")}
          </p>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}
