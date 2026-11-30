import { Gift, Sparkles } from "lucide-react";

export function GiftCardArt({ eyebrow, value, note, label, className = "" }: { eyebrow: string; value: string; note: string; label: string; className?: string }) {
  return (
    <section className={`gift-card-stage ${className}`} aria-label={label}>
      <div className="gift-card-back gift-card-back-one" aria-hidden="true"><span>Share something<br />they'll love.</span><Gift size={28} /></div>
      <div className="gift-card-back gift-card-back-two" aria-hidden="true"><Sparkles size={30} /></div>
      <div className="gift-card-front">
        <div className="gift-card-brand"><strong>CEYO</strong></div>
        <div className="gift-card-value"><small>{eyebrow}</small><strong>{value}</strong></div>
        <span className="gift-card-note">{note}</span>
      </div>
    </section>
  );
}
