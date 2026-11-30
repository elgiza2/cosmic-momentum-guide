import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, Copy, Gift } from "lucide-react";
import { GiftCardArt } from "@/components/billing/GiftCardArt";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { backToPrevious } from "@/hooks/useSmartBack";
import { CREDITS_CHANGED_EVENT } from "@/hooks/useCredits";
import { priceOf, type BillingInterval, type Tier } from "@/lib/payments/plans";
import { isGiftCode, listGiftCards, normalizeGiftCode, redeemGiftCard, type GiftCard } from "@/lib/payments/giftCards";
import "@/styles/agent-hub.css";
import "@/styles/ceyo.css";
import "@/styles/gift-cards.css";

const CheckoutSheet = lazy(() => import("@/components/billing/CheckoutSheet").then((module) => ({ default: module.CheckoutSheet })));
const GIFT_PLANS: { id: Tier; name: string }[] = [{ id: "plus", name: "Ceyo Plus" }, { id: "pro", name: "Ceyo Pro" }, { id: "ultra", name: "Ceyo Ultra" }];

export default function GiftCardsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"buy" | "redeem" | "cards">("buy");
  const [tier, setTier] = useState<Tier>("plus");
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [checkout, setCheckout] = useState(false);
  const [code, setCode] = useState("");
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState("");
  const selected = useMemo(() => GIFT_PLANS.find((plan) => plan.id === tier) ?? { id: "plus" as const, name: "Ceyo Plus" }, [tier]);
  const price = priceOf(tier, interval) ?? 0;

  const loadCards = useCallback(async () => {
    try { setCards(await listGiftCards()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load gift cards"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadCards(); }, [loadCards]);

  const redeem = async () => {
    setError(""); setSuccess("");
    if (!isGiftCode(code)) { setError("Enter a valid code like CEYO-ABCDE-23456"); return; }
    setRedeeming(true);
    try {
      const result = await redeemGiftCard(code);
      const name = GIFT_PLANS.find((plan) => plan.id === result.plan)?.name ?? result.plan;
      setSuccess(`${name} is active until ${new Date(result.current_period_end).toLocaleDateString()}.`);
      setCode("");
      window.dispatchEvent(new Event(CREDITS_CHANGED_EVENT));
      toast.success("Gift card redeemed");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This gift card could not be redeemed");
    } finally { setRedeeming(false); }
  };

  const copy = async (card: GiftCard) => {
    try {
      await navigator.clipboard.writeText(card.code);
      setCopied(card.id);
      toast.success("Gift code copied");
      window.setTimeout(() => setCopied((current) => current === card.id ? "" : current), 1600);
    } catch { toast.error("Could not copy the code"); }
  };

  return (
    <div className="agent-hub ceyo-page gift-cards-page">
      <div className="ceyo-top gift-cards-header app-floating-controls" aria-label="Page actions">
        <Button variant="ghost" size="icon" className="gx-round" aria-label="Back" onClick={() => backToPrevious(() => navigate("/settings/subscription"))}><ChevronLeft size={21} /></Button>
        <span className="ceyo-top-action" />
      </div>
      <main className="ceyo-scroll gift-cards-scroll" data-view={tab}>
        <h1 className="app-page-title">Gift cards</h1>
        <GiftCardArt eyebrow={`${selected.name} · ${interval === "yearly" ? "1 year" : "1 month"}`} value={`$${price}`} note="" label={`${selected.name} ${interval} gift card`} />


        <div className="gift-card-tabs" aria-label="Gift card actions">
          <Button variant="ghost" type="button" data-on={tab === "buy"} aria-pressed={tab === "buy"} onClick={() => { setTab("buy"); setError(""); setSuccess(""); }}>Buy</Button>
          <Button variant="ghost" type="button" data-on={tab === "redeem"} aria-pressed={tab === "redeem"} onClick={() => { setTab("redeem"); setError(""); setSuccess(""); }}>Redeem</Button>
          <Button variant="ghost" type="button" data-on={tab === "cards"} aria-pressed={tab === "cards"} onClick={() => { setTab("cards"); setError(""); setSuccess(""); }}>My cards{cards.length ? ` · ${cards.length}` : ""}</Button>
        </div>

        {tab === "buy" ? <section className="gift-buy-section" aria-label="Choose a gift subscription">
          <div className="gift-section-heading"><h3>Choose a plan</h3><div className="gift-interval"><Button variant="ghost" type="button" data-on={interval === "monthly"} onClick={() => setInterval("monthly")}>Monthly</Button><Button variant="ghost" type="button" data-on={interval === "yearly"} onClick={() => setInterval("yearly")}>Yearly</Button></div></div>
          <div className="gift-plan-list">{GIFT_PLANS.map((plan) => <Button variant="ghost" type="button" key={plan.id} className="gift-plan" data-on={tier === plan.id} aria-pressed={tier === plan.id} onClick={() => setTier(plan.id)}><span className="gift-plan-check">{tier === plan.id && <Check size={14} />}</span><span><strong>{plan.name}</strong><small>{plan.id === "plus" ? "More everyday AI" : plan.id === "pro" ? "For your biggest ideas" : "Our highest limits"}</small></span><b>${priceOf(plan.id, interval)}</b></Button>)}</div>

          <Button variant="neutral" size="lg" className="w-full rounded-full" onClick={() => { setError(""); setCheckout(true); }}>Buy gift card · ${price}</Button>
          <p className="gift-fine-print">One-time purchase. Your own subscription will not change.</p>
        </section> : tab === "redeem" ? <section className="gift-redeem-section" aria-label="Redeem a gift card">
          <span className="gift-redeem-icon"><Gift size={24} /></span><h3>Have a gift code?</h3><p>Enter it below to activate or extend your subscription.</p>
          <label className="gift-code-field"><span>Gift card code</span><input aria-label="Gift card code" value={code} onChange={(event) => { setCode(normalizeGiftCode(event.target.value).slice(0, 16)); setError(""); setSuccess(""); }} placeholder="CEYO-XXXXX-XXXXX" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={16} /></label>
          <Button variant="neutral" size="lg" className="w-full rounded-full" disabled={redeeming || !code.trim()} onClick={() => void redeem()}>{redeeming ? "Redeeming…" : "Redeem gift card"}</Button>
          <p className="gift-fine-print">Each code can be redeemed once. An existing paid period is extended.</p>
        </section> : null}
        {error && <p className="gift-message gift-message-error" role="alert">{error}</p>}
        {success && <p className="gift-message gift-message-success" role="status">{success}</p>}

        {tab === "cards" && <section className="gift-history" aria-label="Your gift cards"><div className="gift-section-heading"><h3>Your gift cards</h3>{loading && <span>Loading…</span>}</div>
          {!loading && !cards.length && <div className="gift-empty"><Gift size={22} /><p>Your purchased gift cards will appear here.</p></div>}
          <div className="gift-history-list">{cards.map((card) => <article className="gift-history-card" key={card.id}><span className="gift-history-icon"><Gift size={19} /></span><div><strong>{GIFT_PLANS.find((plan) => plan.id === card.tier)?.name} · {card.interval === "yearly" ? "Yearly" : "Monthly"}</strong><code>{card.status === "pending" ? "Waiting for payment" : card.code}</code><small>{card.status === "redeemed" ? "Redeemed" : card.status === "paid" ? "Ready to share" : "Payment pending"}</small></div>{card.status === "paid" && <Button variant="ghost" size="icon" aria-label={`Copy ${card.code}`} onClick={() => void copy(card)}>{copied === card.id ? <Check size={18} /> : <Copy size={18} />}</Button>}</article>)}</div>
        </section>}
      </main>
      {checkout && <Suspense fallback={<div className="gift-checkout-loading" role="status">Opening secure checkout…</div>}><CheckoutSheet gift tier={tier} name={selected.name} interval={interval} onClose={() => setCheckout(false)} onPaid={() => void loadCards()} /></Suspense>}
    </div>
  );
}
