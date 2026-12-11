import { AdPhase, BidStatus, Opp } from "./store";
import { Tone, TonePill } from "./ui";

export const PHASE_TONE: Record<AdPhase, Tone> = { Draft: "muted", Open: "info", Evaluating: "warn", Awarded: "ok" };
export const PHASE_LABEL: Record<AdPhase, string> = { Draft: "Draft", Open: "Open for responses", Evaluating: "Closed, evaluating", Awarded: "Awarded" };
export const BID_TONE: Record<BidStatus, Tone> = { Applied: "info", "Under Review": "warn", "Need Clarification": "alert", Awarded: "ok", "Not Awarded": "bad" };
export const BID_LABEL: Record<BidStatus, string> = { Applied: "Submitted", "Under Review": "Under review", "Need Clarification": "Waiting on vendor", Awarded: "Awarded", "Not Awarded": "Not awarded" };
export const PhasePill = ({ p }: { p: AdPhase }) => <TonePill tone={PHASE_TONE[p]}>{PHASE_LABEL[p]}</TonePill>;
export const BidPill = ({ s }: { s: BidStatus }) => <TonePill tone={BID_TONE[s]}>{BID_LABEL[s]}</TonePill>;
export const mandatoryCount = (o: Opp, docs: Record<string, unknown>, mandatory: (d: string) => boolean) => ({ have: o.docs.filter(d => mandatory(d) && docs[d]).length, need: o.docs.filter(mandatory).length });

const AV = ["#0b6d96", "#6b4fd8", "#00693a", "#b4440c", "#8a5a00", "#a33a6e"];
/** Round initials badge, colour picked from the vendor key. */
export function Avatar({ name, k, size = 36 }: { name: string; k: string; size?: number }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const c = AV[[...k].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AV.length];
  return <span className="rounded-full grid place-items-center text-white font-bold flex-shrink-0" style={{ width: size, height: size, backgroundColor: c, fontSize: size * 0.36 }} aria-hidden>{ini}</span>;
}
/** Stable vendor reference such as VEN0086372. */
export const vendorRef = (k: string) => (k === "me" ? "V-100482" : "VEN" + String(80000 + ([...k].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7) % 9999)).padStart(7, "0"));
