import { AdPhase, BidStatus, Opp } from "./store";
import { Tone, TonePill } from "./ui";

export const PHASE_TONE: Record<AdPhase, Tone> = { Draft: "muted", Open: "info", Evaluating: "warn", Awarded: "ok" };
export const PHASE_LABEL: Record<AdPhase, string> = { Draft: "Draft", Open: "Open for responses", Evaluating: "Closed, evaluating", Awarded: "Awarded" };
export const BID_TONE: Record<BidStatus, Tone> = { Applied: "info", "Under Review": "warn", "Need Clarification": "alert", Awarded: "ok", "Not Awarded": "bad" };
export const BID_LABEL: Record<BidStatus, string> = { Applied: "Submitted", "Under Review": "Under review", "Need Clarification": "Waiting on vendor", Awarded: "Awarded", "Not Awarded": "Not awarded" };
export const PhasePill = ({ p }: { p: AdPhase }) => <TonePill tone={PHASE_TONE[p]}>{PHASE_LABEL[p]}</TonePill>;
export const BidPill = ({ s }: { s: BidStatus }) => <TonePill tone={BID_TONE[s]}>{BID_LABEL[s]}</TonePill>;
export const mandatoryCount = (o: Opp, docs: Record<string, unknown>, mandatory: (d: string) => boolean) => ({ have: o.docs.filter(d => mandatory(d) && docs[d]).length, need: o.docs.filter(mandatory).length });
