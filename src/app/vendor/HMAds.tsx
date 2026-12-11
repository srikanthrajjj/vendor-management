import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { ADS, AdDraft, AdPhase, DOCS, addDays, adPhase, bidsFor, countdown, fmtDate, oppById, saveAd, useVendor } from "./store";
import { Btn, Card, CardHead, Empty, Field, Nav, PageHeader, Pager, PillTabs, TonePill, fail, inputCls, ok } from "./ui";
import { PhasePill } from "./hmUi";

const TABS: [string, string, (p: AdPhase) => boolean][] = [
  ["all", "All", () => true], ["open", "Open", p => p === "Open"], ["evaluating", "Closed, evaluating", p => p === "Evaluating"], ["awarded", "Awarded", p => p === "Awarded"], ["draft", "Drafts", p => p === "Draft"],
];
const PAGE = 10;
/** Review status shown against each advertisement in the list. */
function ReviewPill({ phase, n, review }: { phase: AdPhase; n: number; review: number }) {
  if (phase === "Draft" || phase === "Awarded") return <PhasePill p={phase} />;
  if (n === 0) return <TonePill tone="muted">No responses</TonePill>;
  return review > 0 ? <TonePill tone="alert">To review</TonePill> : <TonePill tone="warn">Under review</TonePill>;
}
const COLS = "md:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_150px]";

export function HMAdList({ tab, go }: { tab: string; go: Nav }) {
  const s = useVendor();
  const [q, setQ] = useState(""); const [page, setPage] = useState(1);
  const cur = TABS.find(t => t[0] === tab) ? tab : "all";
  useEffect(() => { setQ(""); setPage(1); }, [cur]);
  useEffect(() => setPage(1), [q]);
  const match = TABS.find(t => t[0] === cur)![2];
  const list = ADS.filter(o => match(adPhase(o)) && `${o.no} ${o.title}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => +b.published - +a.published);
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), pg = Math.min(page, pages);
  return (
    <>
      <PageHeader title="Advertisements" sub="Everything you have published, with responses and decisions" right={<Btn onClick={() => go("hm-publish")}><Plus className="w-3.5 h-3.5" aria-hidden />Publish new advertisement</Btn>} />
      <div className="p-6 flex flex-col gap-5">
        <Card className="overflow-hidden">
          <PillTabs label="Advertisement status" value={cur} onChange={k => go("hm-ads", null, k)} items={TABS.map(([k, l, m]) => ({ key: k, label: l, count: ADS.filter(o => m(adPhase(o))).length }))} />
          <div className="p-4 border-b border-[rgba(0,0,0,0.07)]">
            <label htmlFor="ad-q" className="sr-only">Search advertisements</label>
            <input id="ad-q" className={inputCls() + " max-w-xl"} placeholder="Search by number or title" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <div className={`hidden md:grid ${COLS} gap-x-4 px-5 py-2.5 bg-[#f8fafc] border-b border-[rgba(0,0,0,0.07)] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]`}>
            <span>Advertisement</span><span>Title</span><span>Deadline</span><span>Responses</span><span className="text-right">Status</span>
          </div>
          {list.length === 0 ? <Empty title={q ? "No advertisements match" : "Nothing here yet"}>{q ? "Clear the search to see more." : "Publish an advertisement to start receiving responses."}</Empty> : (
            <ul>{list.slice((pg - 1) * PAGE, pg * PAGE).map(o => {
              const bids = bidsFor(s, o.id), review = bids.filter(b => b.status === "Applied").length, phase = adPhase(o);
              return (
                <li key={o.id} className={`grid grid-cols-2 ${COLS} gap-x-4 gap-y-1 items-center px-5 py-3.5 border-t first:border-0 border-[rgba(0,0,0,0.07)] hover:bg-[#f8fafc]`}>
                  <p><button onClick={() => go(phase === "Draft" ? "hm-publish" : "hm-ads", o.id, phase === "Draft" ? "" : "responses")} aria-label={`Open ${o.no}`} className="text-sm font-bold text-[#0b6d96] tabular-nums hover:underline underline-offset-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2]">{o.no}</button></p>
                  <span className="md:hidden justify-self-end"><ReviewPill phase={phase} n={bids.length} review={review} /></span>
                  <p className="col-span-2 md:col-span-1 min-w-0"><button onClick={() => go(phase === "Draft" ? "hm-publish" : "hm-ads", o.id, phase === "Draft" ? "" : "responses")} className="text-[13px] font-semibold text-[#1a2942] truncate max-w-full text-left hover:underline underline-offset-2">{o.title || "Untitled draft"}</button></p>
                  <div className="text-[13px] text-[#37495f] tabular-nums">{phase === "Draft" ? "—" : fmtDate(o.deadline)}{phase === "Open" && <p className="text-xs text-[#6b7c8e]">{countdown(o)}</p>}</div>
                  <p className="text-[13px] text-[#37495f]"><b className="text-[#0f1f38]">{bids.length}</b></p>
                  <span className="hidden md:block justify-self-end"><ReviewPill phase={phase} n={bids.length} review={review} /></span>
                </li>);
            })}</ul>)}
        </Card>
        {pages > 1 && <Pager page={pg} pages={pages} setPage={setPage} from={(pg - 1) * PAGE + 1} to={Math.min(pg * PAGE, list.length)} total={list.length} />}
      </div>
    </>
  );
}

/* ───────── Publish / edit draft ───────── */
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const DEFAULT_CRIT: [string, number][] = [["Technical compliance", 40], ["Price competitiveness", 30], ["Relevant experience", 20], ["Delivery timeline", 10]];

export function HMPublish({ id, go }: { id: string | null; go: Nav }) {
  useVendor();
  const existing = oppById(id);
  const [f, setF] = useState<AdDraft>(() => existing && existing.state === "Draft"
    ? { id: existing.id, title: existing.title, loc: existing.loc, cur: existing.cur, budget: existing.budget, type: existing.type, duration: existing.duration, summary: existing.summary, docs: existing.docs, crit: existing.crit.map(c => [...c] as [string, number]), deadline: iso(existing.deadline), contractType: existing.contractType, arrangement: existing.arrangement, background: existing.background, purpose: existing.purpose, requirements: existing.requirements, torFile: existing.torFile, remarks: existing.remarks }
    : { title: "", loc: "", cur: "USD", budget: "", type: "Open Tender", duration: "", summary: "", docs: ["tech", "fin", "reg", "tax", "coc"], crit: DEFAULT_CRIT.map(c => [...c] as [string, number]), deadline: iso(addDays(30)) });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof AdDraft>(k: K, v: AdDraft[K]) => setF(p => ({ ...p, [k]: v }));
  const total = f.crit.reduce((n, [, w]) => n + (Number(w) || 0), 0);
  const err = {
    title: !f.title.trim() && "Enter a title.", loc: !f.loc.trim() && "Enter the beneficiary country or territory.", budget: !f.budget.trim() && "Enter the estimated budget.",
    duration: !f.duration.trim() && "Enter the contract duration.", summary: f.summary.trim().length < 20 && "Write a summary of at least 20 characters.",
    deadline: !f.deadline ? "Choose a deadline." : f.deadline <= iso(addDays(0)) ? "The deadline must be after today." : "",
    docs: f.docs.length === 0 && "Choose at least one required document.",
    crit: f.crit.length < 2 ? "Add at least two criteria." : f.crit.some(([n]) => !n.trim()) ? "Name every criterion." : total !== 100 ? `Weights add up to ${total}. They must add up to 100.` : "",
  };
  const bad = (k: keyof typeof err) => (tried && err[k]) || undefined;
  const publish = () => {
    setTried(true);
    if (Object.values(err).some(Boolean)) return fail("Complete the highlighted items to publish.");
    const nid = saveAd(f, true);
    ok(`Published ${nid.toUpperCase()}. Vendors can see it in Opportunities now.`, 6000); go("hm-ads", nid, "responses");
  };
  const draft = () => {
    if (!f.title.trim()) return fail("Give the draft a title first.");
    const nid = saveAd(f, false); ok(`Draft saved as ${nid.toUpperCase()}.`); go("hm-ads", null, "draft");
  };
  return (
    <>
      <PageHeader title={existing ? `Edit ${existing.no}` : "Publish new advertisement"} sub="Vendors see this in Opportunities as soon as you publish." />
      <div className="p-6 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHead title="Advertisement" />
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
              <div className="sm:col-span-2"><Field label="Title" required htmlFor="ad-title" error={bad("title") || undefined}><input id="ad-title" className={inputCls(!!bad("title"))} value={f.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Supply of school furniture for 40 primary schools" /></Field></div>
              <Field label="Beneficiary country or territory" required htmlFor="ad-loc" error={bad("loc") || undefined}><input id="ad-loc" className={inputCls(!!bad("loc"))} value={f.loc} onChange={e => set("loc", e.target.value)} /></Field>
              <Field label="Tender type" htmlFor="ad-type"><select id="ad-type" className={inputCls()} value={f.type} onChange={e => set("type", e.target.value)}><option>Open Tender</option><option>Restricted Tender</option><option>Individual Consultancy</option></select></Field>
              <Field label="Estimated budget" required htmlFor="ad-budget" error={bad("budget") || undefined}><input id="ad-budget" className={inputCls(!!bad("budget"))} value={f.budget} onChange={e => set("budget", e.target.value)} placeholder="e.g. 1,850,000" /></Field>
              <Field label="Currency" htmlFor="ad-cur"><select id="ad-cur" className={inputCls()} value={f.cur} onChange={e => set("cur", e.target.value)}>{["USD", "EUR", "GBP", "INR", "AED"].map(c => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Contract duration" required htmlFor="ad-dur" error={bad("duration") || undefined}><input id="ad-dur" className={inputCls(!!bad("duration"))} value={f.duration} onChange={e => set("duration", e.target.value)} placeholder="e.g. 6 months delivery + 2 years warranty" /></Field>
              <Field label="Deadline for submission" required htmlFor="ad-deadline" error={bad("deadline") || undefined}><input id="ad-deadline" type="date" className={inputCls(!!bad("deadline"))} value={f.deadline} onChange={e => set("deadline", e.target.value)} /></Field>
              <div className="sm:col-span-2"><Field label="Summary" required htmlFor="ad-sum" error={bad("summary") || undefined}><textarea id="ad-sum" rows={5} className={inputCls(!!bad("summary")) + " resize-y"} value={f.summary} onChange={e => set("summary", e.target.value)} placeholder="What do you need, and why? Vendors read this first." /></Field></div>
            </div>
          </Card>

          <Card>
            <CardHead title="Terms of reference" sub="Optional. Shown to vendors on the advertisement." />
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
              <Field label="Contract type" htmlFor="ad-ctype"><select id="ad-ctype" className={inputCls()} value={f.contractType || ""} onChange={e => set("contractType", e.target.value)}><option value="">Not specified</option><option>Consultant</option><option>Supplier</option><option>Service provider</option></select></Field>
              <Field label="Working arrangement" htmlFor="ad-arr"><input id="ad-arr" className={inputCls()} value={f.arrangement || ""} onChange={e => set("arrangement", e.target.value)} placeholder="For example: Home based with travel" /></Field>
              <div className="sm:col-span-2"><Field label="Background" htmlFor="ad-bg"><textarea id="ad-bg" rows={4} className={inputCls() + " resize-y"} value={f.background || ""} onChange={e => set("background", e.target.value)} /></Field></div>
              <div className="sm:col-span-2"><Field label="Purpose of the assignment" htmlFor="ad-purp"><textarea id="ad-purp" rows={4} className={inputCls() + " resize-y"} value={f.purpose || ""} onChange={e => set("purpose", e.target.value)} /></Field></div>
              <div className="sm:col-span-2"><Field label="Minimum requirements (one per line)" htmlFor="ad-req"><textarea id="ad-req" rows={4} className={inputCls() + " resize-y"} value={f.requirements || ""} onChange={e => set("requirements", e.target.value)} /></Field></div>
              <Field label="Terms of reference file" htmlFor="ad-tor"><input id="ad-tor" type="file" accept=".pdf,.doc,.docx" className={inputCls()} onChange={e => set("torFile", e.target.files?.[0]?.name || f.torFile || "")} />{f.torFile && <p className="text-xs text-[#555] mt-1">Attached: {f.torFile}</p>}</Field>
              <div className="sm:col-span-2"><Field label="Remarks" htmlFor="ad-rem"><textarea id="ad-rem" rows={3} className={inputCls() + " resize-y"} value={f.remarks || ""} onChange={e => set("remarks", e.target.value)} /></Field></div>
            </div>
          </Card>

          <Card>
            <CardHead title="Required documents" sub="Vendors must attach every mandatory document to submit." />
            <ul className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
              {Object.entries(DOCS).map(([k, d]) => (
                <li key={k}>
                  <label className="flex items-start gap-2.5 cursor-pointer text-sm">
                    <input type="checkbox" className="mt-1 accent-[#1cabe2] w-4 h-4" checked={f.docs.includes(k)} onChange={e => set("docs", e.target.checked ? [...f.docs, k] : f.docs.filter(x => x !== k))} />
                    <span><span className="font-semibold text-[#1a2942]">{d.label}</span> <span className={`text-[10px] font-semibold rounded-full px-2 py-0.5 ${d.mandatory ? "bg-[#fde6d8] text-[#b4440c]" : "bg-[#eef1f5] text-[#5c7490]"}`}>{d.mandatory ? "Mandatory" : "Optional"}</span><span className="block text-xs text-[#888]">{d.hint}</span></span>
                  </label>
                </li>))}
            </ul>
            {bad("docs") && <p className="px-5 pb-4 text-xs text-red-600 font-medium" role="alert">{bad("docs")}</p>}
          </Card>

          <Card>
            <CardHead title="Evaluation criteria" sub="You score every response against these. The weights decide the ranking." right={<span className={`text-xs font-bold rounded-full px-2.5 py-1 ${total === 100 ? "bg-[#dff3e8] text-[#00693a]" : "bg-[#fde6d8] text-[#b4440c]"}`}>Total {total} / 100</span>} />
            <div className="p-5 flex flex-col gap-3">
              {f.crit.map(([name, w], i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_96px_36px] gap-3 items-center">
                  <input aria-label={`Criterion ${i + 1} name`} className={inputCls()} value={name} onChange={e => set("crit", f.crit.map((c, k) => (k === i ? [e.target.value, c[1]] : c)) as [string, number][])} />
                  <div className="relative"><input aria-label={`Criterion ${i + 1} weight`} type="number" min={0} max={100} className={inputCls() + " pr-7"} value={w} onChange={e => set("crit", f.crit.map((c, k) => (k === i ? [c[0], Number(e.target.value)] : c)) as [string, number][])} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#888]">%</span></div>
                  <button aria-label={`Remove criterion ${i + 1}`} onClick={() => set("crit", f.crit.filter((_, k) => k !== i))} className="p-2 rounded text-[#888] hover:bg-[#f0f4f8]"><X className="w-4 h-4" /></button>
                </div>))}
              <div><Btn size="sm" variant="secondary" onClick={() => set("crit", [...f.crit, ["", 0]])}><Plus className="w-3 h-3" aria-hidden />Add criterion</Btn></div>
              {bad("crit") && <p className="text-xs text-red-600 font-medium" role="alert">{bad("crit")}</p>}
            </div>
          </Card>

          <div className="flex gap-3 flex-wrap"><Btn onClick={publish}>Publish advertisement</Btn><Btn variant="secondary" onClick={draft}>Save as draft</Btn><Btn variant="ghost" onClick={() => go("hm-ads")}>Cancel</Btn></div>
        </div>
        <Card className="p-5">
          <h2 className="text-sm font-bold text-[#1a2942] mb-2">When you publish</h2>
          <ul className="list-disc pl-4 text-xs text-[#555] flex flex-col gap-1.5">
            <li>The advertisement appears in every vendor's Opportunities list with the next free ADV number.</li>
            <li>Vendors respond by attaching the documents you require.</li>
            <li>You review each response, score it against your criteria and award manually.</li>
            <li>The winner gets a contract. Everyone else is told they were not awarded.</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
