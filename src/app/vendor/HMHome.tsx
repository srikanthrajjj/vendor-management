import { ADS, adPhase, bidsFor, countdown, fmtDate, hmCounts, useVendor } from "./store";
import { Btn, Card, CardHead, Empty, Nav, PageHeader, StatCard } from "./ui";

export function HMDashboard({ go }: { go: Nav }) {
  const s = useVendor(); const c = hmCounts(s);
  const rows = ADS.filter(o => adPhase(o) !== "Draft" && adPhase(o) !== "Awarded").map(o => {
    const bids = bidsFor(s, o.id);
    return { o, review: bids.filter(b => b.status === "Applied").length, waiting: bids.filter(b => b.status === "Need Clarification").length, total: bids.length, phase: adPhase(o) };
  }).filter(r => r.review > 0 || r.waiting > 0 || r.phase === "Evaluating").sort((a, b) => b.review - a.review);
  return (
    <>
      <PageHeader title="Hiring Manager overview" sub="Publish advertisements, compare vendor responses and award contracts" right={<Btn onClick={() => go("hm-publish")}>Publish new advertisement</Btn>} />
      <div className="p-6 flex flex-col gap-6">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Open advertisements" count={c.open} hint="Accepting vendor responses" onClick={() => go("hm-ads", null, "open")} />
          <StatCard label="Responses to review" count={c.toReview} hint="Submitted, not opened yet" tone={c.toReview ? "alert" : "muted"} onClick={() => go("hm-ads", null, "all")} />
          <StatCard label="Waiting on vendors" count={c.waiting} hint="Clarification requested" tone="muted" onClick={() => go("hm-ads", null, "all")} />
          <StatCard label="Ready to award" count={c.evaluating} hint="Deadline passed, no award yet" tone={c.evaluating ? "alert" : "muted"} onClick={() => go("hm-ads", null, "evaluating")} />
        </div>
        <Card className="overflow-hidden">
          <CardHead title="Needs your attention" sub="Advertisements with responses to review or a decision to make" />
          {rows.length === 0 ? <Empty title="You are all caught up">Nothing is waiting on you right now.</Empty> : (
            <ul>{rows.map(({ o, review, waiting, total, phase }) => (
              <li key={o.id} className="flex items-center gap-4 px-5 py-3.5 border-t first:border-0 border-[rgba(0,0,0,0.07)]">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#1a2942] truncate">{o.title}</p>
                  <p className="text-xs text-[#6b7c8e]">{o.no} · {phase === "Evaluating" ? "Deadline passed, ready to award" : `${countdown(o)} · closes ${fmtDate(o.deadline)}`}</p>
                </div>
                <div className="hidden sm:block text-xs text-right text-[#37495f]"><b className="text-[#0f1f38]">{total}</b> response{total === 1 ? "" : "s"}{review > 0 && <span className="text-[#b4440c] font-semibold"> · {review} to review</span>}{waiting > 0 && <span> · {waiting} waiting on vendor</span>}</div>
                <Btn size="sm" onClick={() => go("hm-ads", o.id, "responses")}>{review > 0 ? "Review" : "Open"}</Btn>
              </li>))}</ul>)}
        </Card>
      </div>
    </>
  );
}

export function HMAwards({ go }: { go: Nav }) {
  const s = useVendor();
  const awarded = ADS.filter(o => o.state === "Awarded");
  return (
    <>
      <PageHeader title="Awards" sub="Contracts you have awarded, with the reason recorded at the time" />
      <div className="p-6">
        <Card className="overflow-hidden">
          {awarded.length === 0 ? <Empty title="No awards yet">Awarded advertisements appear here.</Empty> : (
            <ul>{awarded.map(o => {
              const m = s.adMeta[o.id]; const w = bidsFor(s, o.id).find(b => b.key === o.awardedTo);
              return (
                <li key={o.id} className="px-5 py-4 border-t first:border-0 border-[rgba(0,0,0,0.07)]">
                  <div className="flex items-start gap-4 flex-wrap">
                    <div className="flex-1 min-w-[260px]">
                      <p className="text-sm font-bold text-[#1a2942]">{o.title}</p>
                      <p className="text-xs text-[#6b7c8e]">{o.no} · awarded {m?.awardedAt ? fmtDate(m.awardedAt) : ""}</p>
                    </div>
                    <div className="text-sm"><p className="text-xs text-[#6b7c8e]">Winner</p><p className="font-semibold text-[#00693a]">{w?.vendor.name ?? "—"}</p></div>
                    <div className="text-sm"><p className="text-xs text-[#6b7c8e]">Contract PO</p><p className="font-semibold tabular-nums text-[#1a2942]">{m?.po ?? "—"}</p></div>
                    <Btn size="sm" variant="secondary" onClick={() => go("hm-ads", o.id, "responses")}>Open</Btn>
                  </div>
                  {m?.justification && <p className="text-xs text-[#555] mt-2 max-w-[90ch]"><b className="text-[#1a2942]">Reason: </b>{m.justification}</p>}
                </li>);
            })}</ul>)}
        </Card>
      </div>
    </>
  );
}
