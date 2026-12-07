import type { BidView, Eval, Opp } from "./store";
import { totalScore } from "./store";
import { PROFILES } from "./hmData";

/* Prototype "AI comparison". It reads every input on the comparison screen (scores, documents,
   profile facts, certifications, status, messages) and writes a plain-language summary.
   It runs in the browser from those inputs only, so a real model can replace it later. */

export type AiVendor = { name: string; total: number | null; strengths: string[]; risks: string[] };
export type AiResult = { headline: string; reasoning: string; vendors: AiVendor[]; differences: string[]; checks: string[]; inputs: string[] };
type Row = { b: BidView; ev?: Eval; docs: { have: number; need: number } };

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);

export function aiCompare(o: Opp, rows: Row[]): AiResult {
  const withTotals = rows.map(r => ({ ...r, total: totalScore(o.crit, r.ev), p: PROFILES[r.b.key] }));
  const scored = withTotals.filter(r => r.total != null);
  const allScored = scored.length === withTotals.length;
  const ranked = [...scored].sort((a, b) => (b.total as number) - (a.total as number));
  const top = <T,>(f: (r: typeof withTotals[number]) => number | undefined) => {
    const vals = withTotals.map(r => f(r)).filter((x): x is number => x != null);
    return vals.length ? Math.max(...vals) : undefined;
  };
  const bestYears = top(r => r.p?.years), bestSimilar = top(r => r.p?.similar), bestCerts = top(r => r.p?.certs.length);

  const vendors: AiVendor[] = withTotals.map(r => {
    const strengths: string[] = [], risks: string[] = [];
    if (r.total != null && ranked[0] === r && ranked.length >= 2) strengths.push(`Highest weighted score (${r.total} / 100)`);
    o.crit.forEach(([n], k) => {
      const v = r.ev?.scores[k];
      const best = Math.max(...withTotals.map(x => x.ev?.scores[k] ?? -1));
      if (v != null && v === best && best >= 7) strengths.push(`Strongest on ${n.toLowerCase()} (${v} / 10)`);
      if (v != null && v <= 4) risks.push(`Weak on ${n.toLowerCase()} (${v} / 10)`);
    });
    if (r.docs.have === r.docs.need) strengths.push(`All ${r.docs.need} mandatory documents attached`);
    else risks.push(`${r.docs.need - r.docs.have} mandatory document${r.docs.need - r.docs.have > 1 ? "s" : ""} missing`);
    if (r.p) {
      if (bestYears != null && r.p.years === bestYears && withTotals.length > 1) strengths.push(`Most established (${r.p.years} years in business)`);
      if (bestSimilar != null && r.p.similar === bestSimilar && bestSimilar > 0) strengths.push(`Most similar contracts delivered (${r.p.similar})`);
      if (bestCerts != null && r.p.certs.length === bestCerts && bestCerts > 0) strengths.push(`Certified: ${list(r.p.certs)}`);
      if (r.p.certs.length === 0) risks.push("No certifications listed");
      if (bestYears != null && r.p.years <= bestYears / 2) risks.push(`Younger company (${r.p.years} years)`);
    }
    if (r.total == null) risks.push("Not fully scored yet");
    if (r.b.status === "Need Clarification") risks.push("Waiting on the vendor to answer a clarification");
    if (r.b.status === "Not Awarded") risks.push("Already marked not awarded");
    return { name: r.b.vendor.name, total: r.total, strengths: strengths.slice(0, 4), risks: risks.slice(0, 4) };
  });

  let headline: string, reasoning: string;
  if (ranked.length >= 2 && allScored) {
    const [a, b] = ranked, gap = Math.round(((a.total as number) - (b.total as number)) * 10) / 10;
    headline = gap >= 5 ? `${a.b.vendor.name} is the stronger response` : gap > 0 ? `${a.b.vendor.name} leads, but it is a close call` : "The responses are tied on score";
    reasoning = gap >= 5
      ? `It scores ${a.total} against ${b.total} for ${b.b.vendor.name}, a gap of ${gap} points on the weighted criteria.`
      : `Only ${gap} point${gap === 1 ? "" : "s"} separate ${a.b.vendor.name} (${a.total}) and ${b.b.vendor.name} (${b.total}). Experience, documents and risks below should decide it.`;
  } else if (ranked.length === 1) {
    headline = "Score the other responses to compare fairly";
    reasoning = `Only ${ranked[0].b.vendor.name} is fully scored (${ranked[0].total} / 100). A ranking needs every response scored on the same criteria.`;
  } else {
    const exp = [...withTotals].sort((x, y) => (y.p?.years ?? 0) - (x.p?.years ?? 0))[0];
    headline = "No scores yet, so this is a profile-only view";
    reasoning = `${exp.b.vendor.name} has the longest track record${exp.p ? ` (${exp.p.years} years, ${exp.p.similar} similar contracts)` : ""}. Score each response to get a ranking you can defend.`;
  }

  const differences: string[] = [];
  o.crit.forEach(([n], k) => {
    const vals = withTotals.map(r => r.ev?.scores[k]).filter((x): x is number => x != null);
    if (vals.length >= 2 && Math.max(...vals) - Math.min(...vals) >= 3) {
      const hi = withTotals.find(r => r.ev?.scores[k] === Math.max(...vals))!, lo = withTotals.find(r => r.ev?.scores[k] === Math.min(...vals))!;
      differences.push(`${n}: ${hi.b.vendor.name} scores ${Math.max(...vals)} against ${Math.min(...vals)} for ${lo.b.vendor.name}.`);
    }
  });
  const yrs = withTotals.filter(r => r.p).map(r => r.p!.years);
  if (yrs.length >= 2 && Math.max(...yrs) - Math.min(...yrs) >= 4) differences.push(`Experience gap: ${Math.min(...yrs)} to ${Math.max(...yrs)} years in business.`);
  const caps = withTotals.filter(r => r.p).map(r => `${r.b.vendor.name} focuses on ${list(r.p!.capabilities.slice(0, 2))}`);
  if (caps.length >= 2) differences.push(caps.join("; ") + ".");
  if (!differences.length) differences.push("The responses are close on every input shown.");

  const checks: string[] = [];
  if (withTotals.some(r => r.docs.have < r.docs.need)) checks.push("Ask vendors with missing mandatory documents to upload them.");
  if (!allScored) checks.push("Finish scoring every criterion for every response.");
  if (withTotals.some(r => r.b.status === "Need Clarification")) checks.push("Wait for outstanding clarification replies before awarding.");
  if (ranked.length >= 2 && allScored && (ranked[0].total as number) - (ranked[1].total as number) < 5) checks.push("Write the reason for choosing between close scores. It is kept on record at award.");
  if (!checks.length) checks.push("Nothing blocking. Open the leading vendor's review page to award.");

  return {
    headline, reasoning, vendors, differences, checks,
    inputs: ["Criterion scores", "Weighted totals", "Mandatory documents", "Experience and similar contracts", "Certifications", "Capabilities", "Response status", "Messages"],
  };
}
