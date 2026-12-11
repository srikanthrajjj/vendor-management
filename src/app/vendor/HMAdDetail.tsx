import { Fragment, useEffect, useState } from "react";
import { Award, Download, Eye, FileText, LayoutGrid, List, Paperclip, Search, Send, Sparkles } from "lucide-react";
import { ADS, BidView, DOCS, Opp, addDays, adPhase, bidsFor, countdown, evalKey, fmtDate, fmtDateTime, fmtIso, fmtSize, hmAward, hmClarify, hmMessage, docState, hmReject, hmRequestDoc, hmReview, money, oppById, saveEval, totalScore, useVendor } from "./store";
import { Btn, Card, CardHead, Crumbs, Empty, Field, Nav, PillTabs, TonePill, downloadText, fail, inputCls, ok } from "./ui";
import type { FileMeta } from "./store";
import { Avatar, BidPill, PhasePill, vendorRef } from "./hmUi";
import { PROFILES } from "./hmData";
import { AdFacts, AdTerms } from "./AdBody";
import { AiResult, aiCompare } from "./hmAi";

const TABS = [["responses", "Responses"], ["compare", "Compare scores"], ["details", "Details"]] as const;
const mand = (d: string) => DOCS[d].mandatory;
const docCount = (o: Opp, b: BidView) => ({ have: o.docs.filter(d => mand(d) && b.docs[d]).length, need: o.docs.filter(mand).length });

export default function HMAdDetail({ id, tab, go }: { id: string; tab: string; go: Nav }) {
  const s = useVendor();
  const o = oppById(id);
  if (!o) return <div className="p-8"><Empty title="Advertisement not found"><Btn onClick={() => go("hm-ads")}>Back to advertisements</Btn></Empty></div>;
  const bids = bidsFor(s, o.id), phase = adPhase(o), meta = s.adMeta[o.id];
  const reviewKey = tab.startsWith("review:") ? tab.slice(7) : null;
  const rb = reviewKey ? bids.find(b => b.key === reviewKey) : null;
  const cmpKeys = tab.startsWith("compare:") ? tab.slice(8).split(",").filter(Boolean) : null;
  const t = cmpKeys ? "compare" : TABS.some(x => x[0] === tab) ? tab : "responses";
  const winner = meta?.awardedTo ? bids.find(b => b.key === meta.awardedTo) : null;

  if (rb) return <Review o={o} b={rb} go={go} />;
  return (
    <div className="px-8 pt-5 pb-6">
      <Crumbs items={[{ label: "Advertisements", onClick: () => go("hm-ads") }, { label: o.no }]} />
      <div className="flex items-start gap-3 flex-wrap mb-4">
        <h1 className="text-xl font-bold text-[#1a2942] leading-snug flex-1 min-w-[260px]">{o.title}</h1>
        <PhasePill p={phase} />
        {phase === "Draft" && <Btn size="sm" onClick={() => go("hm-publish", o.id)}>Edit and publish</Btn>}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {([["Deadline", fmtDate(o.deadline), phase === "Open" ? countdown(o) : ""], ["Responses", String(bids.length), ""], ["Budget", `${o.cur} ${o.budget}`, o.type], ["Location", o.loc, o.duration]] as const).map(([k, v, h]) => (
          <Card key={k} className="px-4 py-3"><p className="text-[11px] text-[#888]">{k}</p><p className="text-sm font-bold text-[#1a2942] truncate">{v}</p><p className="text-[11px] text-[#888] truncate">{h || " "}</p></Card>))}
      </div>
      {phase === "Awarded" && meta && (
        <div className="rounded-xl border border-[#b7e0c8] bg-[#eefaf3] px-5 py-4 mb-5 text-sm text-[#0b4a2c]" role="status">
          <p className="font-bold flex items-center gap-2"><Award className="w-4 h-4" aria-hidden />Awarded to {winner?.vendor.name ?? "vendor"} · Contract PO {meta.po}</p>
          <p className="text-xs mt-1">{fmtDate(meta.awardedAt!)} · {meta.justification}</p>
        </div>)}
      <div role="tablist" className="flex gap-1 border-b border-[rgba(0,0,0,0.1)] mb-5">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={t === k} onClick={() => go("hm-ads", o.id, k)} className="px-4 py-2.5 text-xs font-bold uppercase tracking-wide -mb-px border-b-[3px]" style={{ color: t === k ? "#1a2942" : "#0b6d96", borderColor: t === k ? "#1cabe2" : "transparent" }}>
            {label}{k === "responses" && <span className="ml-1.5 text-[#888] font-semibold">{bids.length}</span>}
          </button>))}
      </div>
      {t === "responses" && <Responses o={o} bids={bids} go={go} />}
      {t === "compare" && (cmpKeys ? <SideBySide o={o} bids={bids.filter(b => cmpKeys.includes(b.key))} go={go} /> : <Compare o={o} bids={bids} go={go} />)}
      {t === "details" && <Details o={o} />}
    </div>
  );
}

type Stage = "all" | "Applied" | "Under Review" | "Need Clarification" | "Not Awarded" | "Awarded";
const STAGES: [Stage, string][] = [["all", "All"], ["Applied", "To review"], ["Under Review", "Under review"], ["Need Clarification", "Waiting on vendor"], ["Not Awarded", "Not awarded"], ["Awarded", "Awarded"]];

function Responses({ o, bids, go }: { o: Opp; bids: BidView[]; go: Nav }) {
  const s = useVendor();
  const [stage, setStage] = useState<Stage>("all");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"cards" | "list">("cards");
  const [sel, setSel] = useState<string[]>([]);
  if (!bids.length) return <Card><Empty title="No responses yet">{adPhase(o) === "Draft" ? "Publish the advertisement to start receiving responses." : `Vendors can respond until ${fmtDate(o.deadline)}.`}</Empty></Card>;
  const rows = bids.filter(b => (stage === "all" || b.status === stage) && b.vendor.name.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (k: string) => setSel(p => (p.includes(k) ? p.filter(x => x !== k) : p.length >= 3 ? (fail("You can compare up to 3 vendors."), p) : [...p, k]));
  const info = (b: BidView) => ({ c: docCount(o, b), sc: totalScore(o.crit, s.evals[evalKey(o.id, b.key)]) });
  const cols = "md:grid-cols-[28px_minmax(0,2.2fr)_1fr_1fr_1.2fr_80px_90px]";
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <PillTabs label="Response stage" value={stage} onChange={setStage} items={STAGES.filter(([k]) => k === "all" || bids.some(b => b.status === k)).map(([k, l]) => ({ key: k, label: l, count: k === "all" ? bids.length : bids.filter(b => b.status === k).length }))} />
        <div className="p-4 flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-xl">
            <label htmlFor="rs-q" className="sr-only">Search vendors</label>
            <input id="rs-q" className={inputCls() + " pr-9"} placeholder="Search by vendor name" value={q} onChange={e => setQ(e.target.value)} />
            <Search className="w-3.5 h-3.5 text-[#888] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden />
          </div>
          <div className="flex rounded-lg border border-[rgba(0,0,0,0.12)] overflow-hidden" role="group" aria-label="View">
            {([["cards", LayoutGrid, "Cards"], ["list", List, "List"]] as const).map(([k, Ic, l]) => (
              <button key={k} onClick={() => setView(k)} aria-pressed={view === k} aria-label={l} title={l} className="px-3 py-2" style={{ backgroundColor: view === k ? "#e1f0fa" : "#fff", color: view === k ? "#0b5878" : "#6b7c8e" }}><Ic className="w-4 h-4" /></button>))}
          </div>
          <span className="text-xs text-[#888] ml-auto">{sel.length === 0 ? "Select up to 3 vendors to compare" : `${sel.length} selected`}</span>
          <Btn disabled={sel.length < 2} onClick={() => go("hm-ads", o.id, "compare:" + sel.join(","))}>Compare vendors</Btn>
        </div>
      </Card>

      {rows.length === 0 ? <Card><Empty title="No responses match">Clear the search or pick another stage.</Empty></Card> : view === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map(b => { const { c, sc } = info(b), on = sel.includes(b.key); return (
            <Card key={b.key} className={`p-4 flex flex-col gap-3 ${on ? "!border-[#1cabe2] ring-2 ring-[#1cabe2]/30" : ""}`}>
              <div className="flex items-start gap-3">
                <Avatar name={b.vendor.name} k={b.key} size={44} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#1a2942] truncate">{b.vendor.name}</p>
                  <p className="text-xs text-[#6b7c8e]">{PROFILES[b.key]?.type ?? "Company"} · {b.vendor.country}{b.isMe && " · Live vendor"}</p>
                  <p className="text-xs text-[#888] mt-0.5 tabular-nums">{vendorRef(b.key)}</p>
                  <p className="text-xs text-[#888] truncate">{b.vendor.email}</p>
                </div>
                <input type="checkbox" aria-label={`Select ${b.vendor.name} to compare`} className="mt-1 w-4 h-4 accent-[#1cabe2]" checked={on} onChange={() => toggle(b.key)} />
              </div>
              <div className="flex items-center gap-2 flex-wrap"><BidPill s={b.status} /><span className="text-xs text-[#6b7c8e]">Submitted {fmtDate(b.submittedAt)}</span></div>
              <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-[13px] border-t border-[rgba(0,0,0,0.07)] pt-3">
                <dt className="text-[#6b7c8e]">Mandatory documents</dt><dd className={`text-right tabular-nums ${c.have < c.need ? "text-[#b4440c] font-semibold" : ""}`}>{c.have} of {c.need}</dd>
                {o.crit.map(([n], k) => { const v = s.evals[evalKey(o.id, b.key)]?.scores[k]; return <Fragment key={n}><dt className="text-[#6b7c8e] truncate pr-2">{n}</dt><dd className="text-right tabular-nums">{v == null ? <span className="text-[#bbb]">–</span> : v}</dd></Fragment>; })}
                <dt className="font-bold text-[#1a2942] border-t border-[rgba(0,0,0,0.07)] pt-1.5">Weighted score</dt><dd className="text-right font-bold tabular-nums text-[#1a2942] border-t border-[rgba(0,0,0,0.07)] pt-1.5">{sc == null ? <span className="text-[#aaa] font-normal">Not scored</span> : `${sc} / 100`}</dd>
              </dl>
              <Btn size="sm" variant="secondary" className="w-full" onClick={() => go("hm-ads", o.id, "review:" + b.key)}>Review</Btn>
            </Card>); })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className={`hidden md:grid ${cols} gap-x-4 px-5 py-2.5 bg-[#f8fafc] border-b border-[rgba(0,0,0,0.07)] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]`}><span /><span>Vendor</span><span>Submitted</span><span>Mandatory docs</span><span>Status</span><span>Score</span><span /></div>
          <ul>{rows.map(b => { const { c, sc } = info(b); return (
            <li key={b.key} className={`grid grid-cols-2 ${cols} gap-x-4 gap-y-1 items-center px-5 py-3.5 border-t first:border-0 border-[rgba(0,0,0,0.07)] hover:bg-[#f8fafc]`}>
              <input type="checkbox" aria-label={`Select ${b.vendor.name} to compare`} className="w-4 h-4 accent-[#1cabe2]" checked={sel.includes(b.key)} onChange={() => toggle(b.key)} />
              <div className="min-w-0 flex items-center gap-3"><Avatar name={b.vendor.name} k={b.key} /><div className="min-w-0"><p className="text-[13px] font-semibold text-[#1a2942] truncate">{b.vendor.name}{b.isMe && <span className="ml-1.5 text-[10px] font-semibold text-[#0b6d96] bg-[#e3f4fb] rounded-full px-1.5 py-0.5">Live vendor</span>}</p><p className="text-xs text-[#888] truncate">{vendorRef(b.key)} · {b.vendor.email}</p></div></div>
              <span className="text-[13px] text-[#37495f] tabular-nums">{fmtDate(b.submittedAt)}</span>
              <span className={`text-[13px] tabular-nums ${c.have < c.need ? "text-[#b4440c] font-semibold" : "text-[#37495f]"}`}>{c.have} of {c.need}</span>
              <span><BidPill s={b.status} /></span>
              <span className="text-[13px] font-bold text-[#1a2942] tabular-nums">{sc == null ? <span className="text-[#aaa] font-normal">Not scored</span> : `${sc}/100`}</span>
              <span className="justify-self-end"><Btn size="sm" variant="secondary" onClick={() => go("hm-ads", o.id, "review:" + b.key)}>Review</Btn></span>
            </li>); })}</ul>
        </Card>)}
    </div>
  );
}

/** Side-by-side comparison of up to three vendors. */
function SideBySide({ o, bids, go }: { o: Opp; bids: BidView[]; go: Nav }) {
  const s = useVendor();
  if (bids.length < 2) return <Card><Empty title="Pick at least two vendors"><Btn onClick={() => go("hm-ads", o.id, "responses")}>Back to responses</Btn></Empty></Card>;
  const data = bids.map(b => { const ev = s.evals[evalKey(o.id, b.key)]; return { b, ev, total: totalScore(o.crit, ev), c: docCount(o, b) }; });
  const best = Math.max(...data.map(d => d.total ?? -1));
  const [ai, setAi] = useState<AiResult | null>(null);
  const [busy, setBusy] = useState(false);
  const runAi = () => { setBusy(true); setAi(null); setTimeout(() => { setAi(aiCompare(o, data.map(d => ({ b: d.b, ev: d.ev, docs: d.c })))); setBusy(false); }, 1200); };
  const grid = { gridTemplateColumns: `minmax(150px,1fr) repeat(${data.length}, minmax(0,1.3fr))` };
  const Row = ({ label, children }: { label: string; children: (d: typeof data[number], i: number) => React.ReactNode }) => (
    <div className="grid items-center border-t border-[rgba(0,0,0,0.07)] text-[13px]" style={grid}>
      <p className="px-5 py-3 text-[#6b7c8e]">{label}</p>
      {data.map((d, i) => <div key={d.b.key} className="px-4 py-3 text-center">{children(d, i)}</div>)}
    </div>);
  return (
    <div className="flex flex-col gap-4">
      <div><Btn size="sm" variant="ghost" onClick={() => go("hm-ads", o.id, "responses")}>← Back to responses</Btn></div>
      <Card className="overflow-hidden">
        <div className="px-5 py-4 flex items-center gap-3 flex-wrap" style={{ background: "linear-gradient(90deg,#eaf6fc,#f4f0fc)" }}>
          <span className="w-9 h-9 rounded-lg bg-white grid place-items-center"><Sparkles className="w-4.5 h-4.5 text-[#6b4fd8]" aria-hidden /></span>
          <div className="flex-1 min-w-[220px]"><p className="text-sm font-bold text-[#1a2942]">AI comparison</p><p className="text-xs text-[#555]">Reads every input below and explains who is stronger, why, and what to check before awarding.</p></div>
          <Btn onClick={runAi} disabled={busy}>{busy ? "Analysing…" : ai ? "Run again" : "Compare with AI"}</Btn>
        </div>
        {busy && <div className="h-1 bg-[#e8eff7] overflow-hidden" role="progressbar" aria-label="Analysing"><div className="h-full w-1/3 bg-[#6b4fd8] animate-pulse" /></div>}
        {ai && (
          <div className="px-5 py-5 flex flex-col gap-5 border-t border-[rgba(0,0,0,0.07)]" aria-live="polite">
            <div><p className="text-base font-bold text-[#1a2942]">{ai.headline}</p><p className="text-sm text-[#37495f] mt-1 max-w-[80ch]">{ai.reasoning}</p></div>
            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${ai.vendors.length}, minmax(0,1fr))` }}>
              {ai.vendors.map(v => (
                <div key={v.name} className="rounded-lg border border-[rgba(0,0,0,0.1)] p-4 min-w-0">
                  <p className="text-sm font-bold text-[#1a2942] truncate">{v.name}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00693a] mt-3 mb-1">Strengths</p>
                  <ul className="text-[13px] text-[#37495f] list-disc pl-4 flex flex-col gap-1">{v.strengths.length ? v.strengths.map(s => <li key={s}>{s}</li>) : <li className="list-none -ml-4 text-[#999]">None stand out yet</li>}</ul>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#b4440c] mt-3 mb-1">Risks</p>
                  <ul className="text-[13px] text-[#37495f] list-disc pl-4 flex flex-col gap-1">{v.risks.length ? v.risks.map(s => <li key={s}>{s}</li>) : <li className="list-none -ml-4 text-[#999]">No risks found</li>}</ul>
                </div>))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div><p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e] mb-1.5">Key differences</p><ul className="text-[13px] text-[#37495f] list-disc pl-4 flex flex-col gap-1">{ai.differences.map(s => <li key={s}>{s}</li>)}</ul></div>
              <div><p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e] mb-1.5">Before you award</p><ul className="text-[13px] text-[#37495f] list-disc pl-4 flex flex-col gap-1">{ai.checks.map(s => <li key={s}>{s}</li>)}</ul></div>
            </div>
            <p className="text-[11px] text-[#888]">Based on: {ai.inputs.join(", ").toLowerCase()}. This is guidance only. You make the award decision.</p>
          </div>)}
      </Card>
      <Card className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid bg-[#f8fafc]" style={grid}>
            <div className="px-5 py-4 self-center flex flex-col gap-2 text-xs font-semibold text-[#0b6d96]"><span>Vendors →</span><span className="border-t border-[rgba(0,0,0,0.08)] pt-2">Parameters ↓</span></div>
            {data.map(d => <div key={d.b.key} className="px-4 py-5 flex flex-col items-center text-center gap-1"><Avatar name={d.b.vendor.name} k={d.b.key} size={44} /><p className="text-sm font-bold text-[#1a2942] mt-1">{d.b.vendor.name}</p><p className="text-xs text-[#6b7c8e] tabular-nums">{vendorRef(d.b.key)}</p><p className="text-xs text-[#888]">{d.b.vendor.email}</p><p className="text-xs text-[#888] mb-1.5">{d.b.vendor.country}</p><BidPill s={d.b.status} /></div>)}
          </div>
          <Row label="Vendor type">{d => PROFILES[d.b.key]?.type ?? "Not available"}</Row>
          <Row label="Years in business">{d => PROFILES[d.b.key]?.years ?? "Not available"}</Row>
          <Row label="Similar contracts delivered">{d => PROFILES[d.b.key]?.similar ?? "Not available"}</Row>
          <Row label="Current client">{d => PROFILES[d.b.key]?.currentClient ?? "Not available"}</Row>
          <Row label="Key capabilities">{d => PROFILES[d.b.key]?.capabilities.join(", ") ?? "Not available"}</Row>
          <Row label="Certifications">{d => PROFILES[d.b.key]?.certs.join(", ") || "None listed"}</Row>
          <Row label="Submitted">{d => <span className="tabular-nums">{fmtDate(d.b.submittedAt)}</span>}</Row>
          <Row label="Mandatory documents">{d => <span className={d.c.have < d.c.need ? "text-[#b4440c] font-semibold" : ""}>{d.c.have} of {d.c.need}</span>}</Row>
          {o.crit.map(([n, w], k) => {
            const top = Math.max(...data.map(d => d.ev?.scores[k] ?? -1));
            return <Row key={n} label={`${n} (${w}%)`}>{d => { const v = d.ev?.scores[k]; return v == null ? <span className="text-[#bbb]">Not scored</span> : <span className={`tabular-nums ${v === top ? "font-bold text-[#00693a]" : ""}`}>{v} / 10</span>; }}</Row>; })}
          <Row label="Weighted total">{d => d.total == null ? <span className="text-[#bbb]">Not scored</span> : <span className={`text-base font-bold tabular-nums ${d.total === best ? "text-[#00693a]" : "text-[#1a2942]"}`}>{d.total} / 100{d.total === best && <span className="ml-2 text-[10px] font-semibold bg-[#dff3e8] text-[#00693a] rounded-full px-2 py-0.5">Highest</span>}</span>}</Row>
          <Row label="">{d => <Btn size="sm" onClick={() => go("hm-ads", o.id, "review:" + d.b.key)}>Review and decide</Btn>}</Row>
        </div>
      </Card>
      <p className="text-xs text-[#888]">The highest score on each criterion is shown in green. Awarding happens from each vendor's review page.</p>
    </div>
  );
}

function Compare({ o, bids, go }: { o: Opp; bids: BidView[]; go: Nav }) {
  const s = useVendor();
  if (!bids.length) return <Card><Empty title="Nothing to compare yet">Scores appear here once vendors respond and you score them.</Empty></Card>;
  const rows = bids.map(b => { const ev = s.evals[evalKey(o.id, b.key)]; return { b, ev, total: totalScore(o.crit, ev) }; }).sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead><tr className="bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]">
          <th className="text-left px-5 py-2.5 align-bottom">Rank</th><th className="text-left px-3 py-2.5 align-bottom">Vendor</th>
          {o.crit.map(([n, w]) => <th key={n} className="text-center px-3 py-2.5 align-bottom">{n} <span className="text-[#9aa8b6] font-medium">({w}%)</span></th>)}
          <th className="text-center px-3 py-2.5 align-bottom">Total</th><th className="text-left px-3 py-2.5 align-bottom">Status</th><th /></tr></thead>
        <tbody>{rows.map(({ b, ev, total }, i) => (
          <tr key={b.key} className="border-t border-[rgba(0,0,0,0.07)]">
            <td className="px-5 py-3 font-bold text-[#1a2942]">{total == null ? "—" : i + 1}</td>
            <td className="px-3 py-3 font-semibold text-[#1a2942] min-w-[150px]">{b.vendor.name}</td>
            {o.crit.map((_, k) => <td key={k} className="px-3 py-3 text-center tabular-nums text-[#37495f]">{ev?.scores[k] ?? <span className="text-[#bbb]">–</span>}</td>)}
            <td className="px-3 py-3 text-center font-bold tabular-nums text-[#1a2942]">{total ?? <span className="text-[#bbb] font-normal">–</span>}</td>
            <td className="px-3 py-3"><BidPill s={b.status} /></td>
            <td className="px-3 py-3"><Btn size="sm" variant="secondary" onClick={() => go("hm-ads", o.id, "review:" + b.key)}>Review</Btn></td>
          </tr>))}</tbody>
      </table>
      <p className="px-5 py-3 text-xs text-[#888] border-t border-[rgba(0,0,0,0.07)]">Each criterion is scored 0 to 10. Total = weighted score out of 100. Ranking only counts fully scored responses.</p>
    </Card>
  );
}

function Details({ o }: { o: Opp }) {
  return (
    <div className="flex flex-col gap-5">
      <Card><CardHead title="Summary" /><p className="px-5 py-4 text-sm text-[#333] leading-relaxed max-w-[72ch]">{o.summary}</p>{(o.contractType || o.arrangement) && <AdFacts o={o} />}</Card>
      <AdTerms o={o} />
      <Card><CardHead title="Required documents" />
        <ul className="divide-y divide-[rgba(0,0,0,0.06)]">{o.docs.map(d => <li key={d} className="flex items-center gap-3 px-5 py-3 text-sm"><FileText className="w-4 h-4 text-[#999]" aria-hidden /><span className="flex-1 font-semibold text-[#1a2942]">{DOCS[d].label}</span><TonePill tone={DOCS[d].mandatory ? "alert" : "muted"}>{DOCS[d].mandatory ? "Mandatory" : "Optional"}</TonePill></li>)}</ul></Card>
      <Card><CardHead title="Evaluation criteria" />
        <ul className="px-5 py-4 flex flex-col gap-2 text-sm">{o.crit.map(([k, w]) => <li key={k} className="flex justify-between"><span className="text-[#1a2942] font-medium">{k}</span><span className="tabular-nums text-[#555]">{w}%</span></li>)}</ul></Card>
    </div>
  );
}

/* ───────── Review one vendor ───────── */
function Review({ o, b, go }: { o: Opp; b: BidView; go: Nav }) {
  const s = useVendor();
  const ek = evalKey(o.id, b.key), saved = s.evals[ek];
  const [scores, setScores] = useState<(number | null)[]>(() => o.crit.map((_, i) => saved?.scores[i] ?? null));
  const [notes, setNotes] = useState(saved?.notes ?? "");
  const [msg, setMsg] = useState("");
  const [reqDoc, setReqDoc] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [reqWhy, setReqWhy] = useState("");
  const [modal, setModal] = useState(false);
  useEffect(() => { setScores(o.crit.map((_, i) => saved?.scores[i] ?? null)); setNotes(saved?.notes ?? ""); setMsg(""); setReqDoc(null); setReqWhy(""); }, [b.key]); // eslint-disable-line
  const draftEv = { scores, notes, at: "" }, total = totalScore(o.crit, draftEv);
  const dirty = JSON.stringify(scores) !== JSON.stringify(o.crit.map((_, i) => saved?.scores[i] ?? null)) || notes !== (saved?.notes ?? "");
  const decided = adPhase(o) === "Awarded" || b.status === "Awarded" || b.status === "Not Awarded";
  const c = docCount(o, b);
  const save = () => { saveEval(o.id, b.key, scores, notes); ok("Evaluation saved"); };
  const send = (clar: boolean) => {
    if (!msg.trim()) return fail("Write a message first.");
    if (clar) { hmClarify(o.id, b.key, msg.trim()); ok("Clarification requested. The vendor can now update the response."); } else { hmMessage(o.id, b.key, msg.trim()); ok("Message sent"); }
    setMsg("");
  };
  return (
    <div className="px-8 pt-5 pb-6">
      <Crumbs items={[{ label: "Advertisements", onClick: () => go("hm-ads") }, { label: o.no, onClick: () => go("hm-ads", o.id, "responses") }, { label: b.vendor.name }]} />
      <div className="flex items-start gap-3 flex-wrap mb-5">
        <div className="flex-1 min-w-[260px]"><h1 className="text-xl font-bold text-[#1a2942]">{b.vendor.name}</h1><p className="text-xs text-[#888] mt-0.5">{b.vendor.country} · {b.vendor.contact} · {b.vendor.email} · Submitted {fmtDateTime(b.submittedAt)}</p></div>
        <BidPill s={b.status} />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        <div className="flex flex-col gap-5 min-w-0">
          <Card>
            <CardHead title="Documents" sub={`${c.have} of ${c.need} mandatory documents attached`} />
            <ul className="divide-y divide-[rgba(0,0,0,0.06)]">{o.docs.map(d => { const f = b.docs[d]; return (
              <li key={d} className="px-5 py-3">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-[#999] flex-shrink-0" aria-hidden />
                  <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-[#1a2942]">{DOCS[d].label}</p><p className="text-xs text-[#888] truncate">{f ? `${f.name} · ${fmtSize(f.size)}` : "Not attached"}{f?.validTo ? ` · Valid until ${fmtDate(f.validTo)}` : ""}</p>
                    {f && <p className="mt-1 flex gap-3 text-xs font-semibold text-[#0b6d96]">
                      <button type="button" onClick={() => setView(d)} aria-label={`View ${DOCS[d].label}`} className="inline-flex items-center gap-1 hover:underline focus-visible:outline-2 focus-visible:outline-[#1cabe2]"><Eye className="w-3 h-3" aria-hidden />View</button>
                      <button type="button" onClick={() => saveDoc(b, d, f)} aria-label={`Download ${DOCS[d].label}`} className="inline-flex items-center gap-1 hover:underline focus-visible:outline-2 focus-visible:outline-[#1cabe2]"><Download className="w-3 h-3" aria-hidden />Download</button>
                    </p>}</div>
                  {docState(f) && docState(f) !== "Active" && !b.flags?.[d] && <TonePill tone={docState(f) === "Expired" ? "bad" : "warn"}>{docState(f)}</TonePill>}
                  {b.flags?.[d] ? <TonePill tone="alert">Resubmission requested</TonePill> : <TonePill tone={f ? "ok" : DOCS[d].mandatory ? "alert" : "muted"}>{f ? "Attached" : DOCS[d].mandatory ? "Missing" : "Not provided"}</TonePill>}
                  {!decided && !b.flags?.[d] && <Btn size="sm" variant="ghost" className="whitespace-nowrap" aria-label={`Request resubmission of ${DOCS[d].label}`} onClick={() => { setReqDoc(reqDoc === d ? null : d); setReqWhy(""); }}>Request resubmission</Btn>}
                </div>
                {b.flags?.[d] && <p className="text-xs text-[#b3261e] mt-1.5 ml-7">Waiting on vendor: {b.flags[d]}</p>}
                {reqDoc === d && (
                  <div className="mt-3 ml-7 rounded-lg bg-[#f4f9fc] p-3">
                    <label htmlFor="doc-why" className="block text-xs font-medium text-[#1a2942] mb-1">What needs to change in {DOCS[d].label}?</label>
                    <input id="doc-why" className={inputCls()} value={reqWhy} onChange={e => setReqWhy(e.target.value)} placeholder="For example: the scan is unreadable" autoFocus />
                    <div className="flex gap-2 mt-2.5">
                      <Btn size="sm" onClick={() => { if (!reqWhy.trim()) return fail("Add a short reason."); hmRequestDoc(o.id, b.key, d, reqWhy.trim()); setReqDoc(null); setReqWhy(""); ok(`Resubmission of ${DOCS[d].label} requested`); }}>Send request</Btn>
                      <Btn size="sm" variant="ghost" onClick={() => setReqDoc(null)}>Cancel</Btn>
                    </div>
                  </div>)}
              </li>); })}</ul>
          </Card>
          <Card>
            <CardHead title="Messages" sub="Comments stay open for the whole process." />
            <div className="px-5 py-4 flex flex-col gap-3">
              {b.comments.length === 0 && <p className="text-xs text-[#888] py-2">No messages yet.</p>}
              {b.comments.map(m => (
                <div key={m.id} className={`max-w-[80%] rounded-xl px-4 py-2.5 border ${m.by === "hm" ? "self-end bg-[#e9f6fc] border-transparent" : "self-start bg-white border-[rgba(0,0,0,0.1)]"}`}>
                  <p className="text-[11px] font-bold text-[#1a2942]">{m.by === "hm" ? "You" : b.vendor.name}</p>
                  <p className="text-sm text-[#333] whitespace-pre-wrap break-words">{m.text}</p>
                  {m.file && <p className="text-xs mt-1 text-[#0b6d96] flex items-center gap-1"><Paperclip className="w-3 h-3" aria-hidden />{m.file}</p>}
                  <p className="text-[10px] text-[#999] mt-1">{fmtDateTime(m.at)}</p>
                </div>))}
            </div>
            <div className="px-5 pb-5 pt-4 border-t border-[rgba(0,0,0,0.06)]">
              <label htmlFor="hm-msg" className="block text-xs font-medium text-[#1a2942] mb-1">Message to vendor</label>
              <textarea id="hm-msg" rows={3} className={inputCls() + " resize-y"} value={msg} onChange={e => setMsg(e.target.value)} placeholder="Ask a question or request a missing document" />
              <div className="flex gap-3 mt-3 flex-wrap">
                <Btn onClick={() => send(true)} disabled={b.status === "Awarded" || b.status === "Not Awarded"}>Request clarification</Btn>
                <Btn variant="secondary" onClick={() => send(false)}><Send className="w-3.5 h-3.5" aria-hidden />Send message</Btn>
              </div>
              <p className="text-[11px] text-[#888] mt-2">Request clarification reopens the vendor's response for 7 days. Send message only adds a comment.</p>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-5 xl:sticky xl:top-4">
          <Card>
            <CardHead title="Evaluation" sub="Score 0 to 10 on each criterion" right={<span className="text-sm font-bold text-[#1a2942] tabular-nums">{total == null ? "—" : total} / 100</span>} />
            <div className="px-5 py-4 flex flex-col gap-3">
              {o.crit.map(([n, w], i) => (
                <div key={n} className="grid grid-cols-[minmax(0,1fr)_96px] gap-3 items-center">
                  <label htmlFor={`sc-${i}`} className="text-[13px] text-[#1a2942]">{n} <span className="text-[#999] text-xs">{w}%</span></label>
                  <select id={`sc-${i}`} disabled={decided} className={inputCls()} value={scores[i] ?? ""} onChange={e => setScores(p => p.map((x, k) => (k === i ? (e.target.value === "" ? null : Number(e.target.value)) : x)))}>
                    <option value="">Not scored</option>{Array.from({ length: 11 }, (_, n2) => <option key={n2} value={n2}>{n2}</option>)}
                  </select>
                </div>))}
              <Field label="Notes" htmlFor="ev-notes"><textarea id="ev-notes" rows={3} disabled={decided} className={inputCls() + " resize-y"} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Private to you. Vendors never see this." /></Field>
              {!decided && <Btn variant="secondary" onClick={save} disabled={!dirty}>Save evaluation</Btn>}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="text-sm font-bold text-[#1a2942] mb-3">Decision</h2>
            {decided ? <p className="text-xs text-[#555]">{b.status === "Awarded" ? "This vendor was awarded the contract." : b.status === "Not Awarded" ? "This vendor was not awarded." : "This advertisement has been awarded."}</p> : (
              <div className="flex flex-col gap-2">
                <Btn onClick={() => { if (dirty) return fail("Save the evaluation first."); if (totalScore(o.crit, saved) == null) return fail("Score every criterion before awarding."); setModal(true); }}><Award className="w-3.5 h-3.5" aria-hidden />Award contract</Btn>
                {b.status === "Applied" && <Btn variant="secondary" onClick={() => { hmReview(o.id, b.key); ok("Marked as under review"); }}>Mark as under review</Btn>}
                <Btn variant="secondary" onClick={() => { hmReject(o.id, b.key, msg); setMsg(""); ok("Marked as not awarded"); }}>Not awarded</Btn>
                <p className="text-[11px] text-[#888]">Awarding makes this vendor the winner and marks all other responses as not awarded.</p>
              </div>)}
          </Card>
        </div>
      </div>
      {view && b.docs[view] && <DocViewer label={DOCS[view].label} f={b.docs[view]} vendor={b.vendor.name} no={o.no} close={() => setView(null)} onDownload={() => saveDoc(b, view, b.docs[view])} />}
      {modal && <AwardModal o={o} b={b} total={totalScore(o.crit, saved)!} close={() => setModal(false)} done={() => go("hm-ads", o.id, "responses")} />}
    </div>
  );
}

/** The prototype stores file details only, so downloads and previews are placeholders for the vendor's real file. */
function saveDoc(b: BidView, d: string, f: FileMeta) {
  downloadText(f.name.replace(/\.\w+$/, "") + ".txt", `${DOCS[d].label}\nVendor: ${b.vendor.name}\nFile: ${f.name} (${fmtSize(f.size)})\nUploaded: ${fmtDateTime(f.at)}\n\n(Prototype placeholder. The vendor's actual file would download here.)\n`);
}
function DocViewer({ label, f, vendor, no, close, onDownload }: { label: string; f: FileMeta; vendor: string; no: string; close: () => void; onDownload: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={label} onKeyDown={e => e.key === "Escape" && close()} onClick={e => e.target === e.currentTarget && close()}>
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-auto">
        <div className="flex items-start gap-3 px-6 py-4 border-b border-[rgba(0,0,0,0.08)]">
          <div className="flex-1 min-w-0"><h2 className="text-base font-bold text-[#1a2942]">{label}</h2><p className="text-xs text-[#888] break-all">{f.name} · {fmtSize(f.size)} · {vendor} · {no}</p></div>
          <Btn size="sm" variant="secondary" onClick={onDownload}><Download className="w-3.5 h-3.5" aria-hidden />Download</Btn>
          <Btn size="sm" variant="ghost" autoFocus onClick={close}>Close</Btn>
        </div>
        <div className="p-6 bg-[#f4f7fa]">
          <div className="mx-auto bg-white border border-[rgba(0,0,0,0.1)] rounded shadow-sm px-8 py-10 min-h-[320px] text-sm text-[#555]">
            <p className="text-lg font-bold text-[#1a2942] mb-3">{label}</p>
            <p>Uploaded {fmtDateTime(f.at)}{f.validTo ? `. Valid until ${fmtDate(f.validTo)}.` : "."}</p>
            <p className="mt-6 rounded-lg bg-[#fff4cf] text-[#7a5200] text-xs px-3 py-2">Prototype preview. The vendor's actual file would be shown here.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
function AwardModal({ o, b, total, close, done }: { o: Opp; b: BidView; total: number; close: () => void; done: () => void }) {
  const s = useVendor();
  const [just, setJust] = useState(""); const [start, setStart] = useState(fmtIso(addDays(0).toISOString())); const [end, setEnd] = useState(fmtIso(addDays(365).toISOString()));
  const [tried, setTried] = useState(false);
  const all = bidsFor(s, o.id).map(x => ({ k: x.key, t: totalScore(o.crit, s.evals[evalKey(o.id, x.key)]) }));
  const best = Math.max(...all.map(x => x.t ?? -1));
  const warns = [total < best && "Another response has a higher score. Explain your choice below.", adPhase(o) === "Open" && "The deadline has not passed yet. Awarding now closes the advertisement.", all.some(x => x.t == null && x.k !== b.key) && "Some responses are not scored yet."].filter(Boolean) as string[];
  const bad = tried && (!just.trim() || end <= start);
  const confirm = () => {
    setTried(true);
    if (!just.trim() || end <= start) return;
    const po = hmAward(o.id, b.key, { justification: just, start, end });
    ok(`Awarded to ${b.vendor.name}. Contract PO ${po} created.`, 6000); close(); done();
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Award contract" onKeyDown={e => e.key === "Escape" && close()}>
      <div className="bg-white rounded-xl w-full max-w-lg p-6 max-h-[90vh] overflow-auto">
        <h2 className="text-base font-bold text-[#1a2942]">Award to {b.vendor.name}?</h2>
        <p className="text-xs text-[#888] mt-1 mb-4">Score {total} / 100 · {o.no}</p>
        {warns.map(w => <p key={w} className="rounded-lg bg-[#fff4cf] text-[#7a5200] text-xs px-3 py-2 mb-2" role="status">{w}</p>)}
        <div className="flex flex-col gap-4 mt-3">
          <Field label="Reason for award" required htmlFor="aw-j" error={tried && !just.trim() ? "Add a short reason. It is kept on record." : undefined}><textarea id="aw-j" autoFocus rows={3} className={inputCls(tried && !just.trim()) + " resize-y"} value={just} onChange={e => setJust(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Contract start" htmlFor="aw-s"><input id="aw-s" type="date" className={inputCls()} value={start} onChange={e => setStart(e.target.value)} /></Field>
            <Field label="Contract end" htmlFor="aw-e" error={bad && end <= start ? "End must be after start." : undefined}><input id="aw-e" type="date" className={inputCls(bad && end <= start)} value={end} onChange={e => setEnd(e.target.value)} /></Field>
          </div>
        </div>
        <div className="flex gap-3 mt-5 justify-end"><Btn variant="ghost" onClick={close}>Cancel</Btn><Btn onClick={confirm}>Confirm award</Btn></div>
      </div>
    </div>
  );
}
void ADS; void Fragment; void money;
