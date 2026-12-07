import { userErrorText } from "@/lib/errors";
import { useEffect, useState } from "react";
import { Wallet, Check, X, Loader2 } from "lucide-react";
import { walletAction } from "@/pages/wallet/walletTokens";

/** Agent-proposed wallet send/trade. Nothing moves until the user taps Confirm here. */
export function WalletApprovalCard({ data }: { data: Record<string, any> }) {
  const key = `wallet-approval:${data.id}`;
  const [status, setStatus] = useState<"pending" | "running" | "done" | "declined" | "failed">("pending");
  const [tx, setTx] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { const v = localStorage.getItem(key); if (v) { const [s, t] = v.split("|"); setStatus(s as any); setTx(t || ""); } }, [key]);
  const save = (s: typeof status, t = "") => { setStatus(s); setTx(t); localStorage.setItem(key, `${s}|${t}`); };
  const net = data.pay ? { pay: String(data.pay), paySym: String(data.paySym), label: String(data.label) } : undefined;
  const confirm = async () => {
    if (data.action !== "send" && !net) { setError("Trade details unavailable."); return; }
    setStatus("running"); setError("");
    try {
      const r = data.action === "send"
        ? await walletAction<{ tx: string }>({ action: "send", token: data.token, to: data.to, amount: String(data.amount) }, String(data.id))
        : await walletAction<{ tx: string }>({ action: "swap", network: data.network, inputMint: data.side === "buy" ? net?.pay : data.token, outputMint: data.side === "buy" ? data.token : net?.pay, amount: Number(data.amount) }, String(data.id));
      save("done", String(r.tx));
    } catch (e) { setStatus("failed"); setError(userErrorText(e, "Could not complete this action.")); }
  };
  const title = data.action === "send" ? `Send ${data.amount} ${data.symbol}` : `${data.side === "buy" ? "Buy" : "Sell"} ${data.symbol} · ${data.amount} ${data.side === "buy" ? net?.paySym : data.symbol}`;
  // Style only: the shared in-chat card shell (ag-card). Wallet logic below is untouched.
  return <div className="ag-card ag-fade-in max-w-[560px]">
    <div className="ag-card__head">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-[color:var(--ag-soft)]"><Wallet size={16} /></span>
      <div className="min-w-0">
        <div>{title}</div>
        <div className="text-[12.5px] font-normal text-[color:var(--ag-muted)]">{data.action === "send" ? "Wallet send" : `Trade on ${net?.label}`}</div>
      </div>
    </div>
    <div className="ag-card__body space-y-3">
      {data.action === "send" ? <p className="break-all text-[13.5px] text-[color:var(--ag-muted)]">To {String(data.to)}</p> : <p className="text-[13.5px] text-[color:var(--ag-muted)]">On {net?.label}, 1% max slippage</p>}
      {data.note && <p className="leading-relaxed">{String(data.note)}</p>}
      {status === "pending" || status === "failed" ? (
        <div className="ag-card__actions">
          <button type="button" className="ag-btn ag-btn--primary" onClick={() => void confirm()}><Check size={15} />Confirm</button>
          <button type="button" className="ag-btn ag-btn--ghost" onClick={() => save("declined")}><X size={15} />Decline</button>
        </div>
      ) : status === "running" ? (
        <p className="ag-status" role="status" data-status="running"><Loader2 className="animate-spin" size={14} />Working…</p>
      ) : (
        <p className="ag-status break-all" role="status" data-status={status === "done" ? "done" : "declined"}>{status === "done" ? <><Check size={14} />Sent{tx ? ` · ${tx.slice(0, 12)}…` : ""}</> : "Declined"}</p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  </div>;
}
