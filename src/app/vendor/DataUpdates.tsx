import { useEffect, useState } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { DataUpdate, DUStatus, duCounts, fmtDate, fmtDateTime, useVendor } from "./store";
import { Btn, Card, CardHead, Empty, ListToolbar, Nav, PageHeader, Pager, StatCard, Tone, TonePill, inputCls } from "./ui";

const TONE: Record<DUStatus, Tone> = { Open: "info", Completed: "ok", Rejected: "bad", Suspended: "warn" };
const TABS: Record<string, { status: DUStatus; title: string; sub: string }> = {
  open: { status: "Open", title: "Open requests", sub: "Waiting for UNICEF to verify your change" },
  completed: { status: "Completed", title: "Completed requests", sub: "Verified and applied to your vendor record" },
  rejected: { status: "Rejected", title: "Rejected requests", sub: "UNICEF could not apply these changes" },
  suspended: { status: "Suspended", title: "Suspended requests", sub: "On hold until you send what UNICEF asked for" },
};
const PAGE = 10;
const COLS = "md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_110px]";
const summary = (u: DataUpdate) => { const c = u.changes[0]; return `${c.label}: ${c.from} → ${c.to}${u.changes.length > 1 ? `  (+${u.changes.length - 1} more)` : ""}`; };

function Row({ u, onOpen }: { u: DataUpdate; onOpen: () => void }) {
  return (
    <li className={`grid grid-cols-2 ${COLS} gap-x-4 gap-y-1 items-center px-5 py-3 border-t first:border-0 border-[rgba(0,0,0,0.07)] hover:bg-[#f8fafc]`}>
      <p><button onClick={onOpen} aria-label={`Open case ${u.id}`} className="text-sm font-bold text-[#0b6d96] tabular-nums hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2] rounded">{u.id}</button></p>
      <span className="md:hidden justify-self-end"><TonePill tone={TONE[u.status]}>{u.status}</TonePill></span>
      <div className="col-span-2 md:col-span-1 min-w-0"><p className="text-[13px] font-semibold text-[#1a2942] truncate">{u.title}</p><p className="text-xs text-[#6b7c8e] truncate">{summary(u)}</p></div>
      <p className="text-[13px] text-[#37495f]">{u.area}</p>
      <p className="text-[13px] text-[#37495f] tabular-nums">{fmtDate(u.submittedAt)}</p>
      <span className="hidden md:block justify-self-end"><TonePill tone={TONE[u.status]}>{u.status}</TonePill></span>
    </li>
  );
}
const Head = () => (
  <div className={`hidden md:grid ${COLS} gap-x-4 px-5 py-2.5 bg-[#f8fafc] border-b border-[rgba(0,0,0,0.07)] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]`}>
    <span>Case</span><span>Request</span><span>Area</span><span>Submitted</span><span className="text-right">Status</span>
  </div>
);

function Overview({ onOpen, go }: { onOpen: (id: string) => void; go: Nav }) {
  const s = useVendor(); const c = duCounts(s);
  const recent = [...s.updates].sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt)).slice(0, 6);
  return (
    <>
      <PageHeader title="My Data Updates" sub="Every change you request to your vendor record is tracked here" right={<Btn onClick={() => go("profile")}>Request a change</Btn>} />
      <div className="p-6 flex flex-col gap-6">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Open" count={c.open} hint="Waiting for UNICEF to verify" onClick={() => go("dataupdates", null, "open")} />
          <StatCard label="Completed" count={c.completed} hint="Applied to your record" tone="ok" onClick={() => go("dataupdates", null, "completed")} />
          <StatCard label="Rejected" count={c.rejected} hint="Needs a corrected request" tone={c.rejected ? "alert" : "muted"} onClick={() => go("dataupdates", null, "rejected")} />
          <StatCard label="Suspended" count={c.suspended} hint="On hold, needs your input" tone={c.suspended ? "alert" : "muted"} onClick={() => go("dataupdates", null, "suspended")} />
        </div>
        <Card className="overflow-hidden"><CardHead title="Recent requests" sub="Latest first" /><Head /><ul>{recent.map(u => <Row key={u.id} u={u} onOpen={() => onOpen(u.id)} />)}</ul></Card>
      </div>
    </>
  );
}

function List({ tab, onOpen, go }: { tab: string; onOpen: (id: string) => void; go: Nav }) {
  const s = useVendor(); const t = TABS[tab];
  const [q, setQ] = useState(""); const [area, setArea] = useState(""); const [sort, setSort] = useState("new"); const [page, setPage] = useState(1);
  useEffect(() => { setQ(""); setArea(""); setSort("new"); setPage(1); }, [tab]);
  useEffect(() => setPage(1), [q, area, sort]);
  const pool = s.updates.filter(u => u.status === t.status);
  const areas = [...new Set(pool.map(u => u.area))];
  const list = pool.filter(u => (!area || u.area === area) && `${u.id} ${u.title} ${u.changes.map(c => `${c.label} ${c.to}`).join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => sort === "old" ? +new Date(a.submittedAt) - +new Date(b.submittedAt) : +new Date(b.submittedAt) - +new Date(a.submittedAt));
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), cur = Math.min(page, pages);
  return (
    <>
      <PageHeader title={t.title} sub={t.sub} right={<Btn onClick={() => go("profile")}>Request a change</Btn>} />
      <div className="p-6 flex flex-col gap-5">
        <ListToolbar id="du-q" q={q} setQ={setQ} placeholder="Search by case number or change"
          filter={areas.length > 1 ? { label: "Area", value: area, set: setArea, options: [["", "All"], ...areas.map(a => [a, a] as [string, string])] } : undefined}
          extra={<><p className="text-sm text-[#37495f]"><b className="text-[#0f1f38]">{list.length}</b>{q || area ? ` of ${pool.length}` : ""} request{list.length === 1 && !q && !area ? "" : "s"}</p>
            <select aria-label="Sort" className={inputCls() + " !w-auto"} value={sort} onChange={e => setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option></select></>} />
        {list.length === 0 ? <Card><Empty title={q || area ? "No requests match" : `No ${t.status.toLowerCase()} requests`}>{q || area ? "Clear the search or filter to see more." : undefined}</Empty></Card> : (
          <>
            <Card className="overflow-hidden"><Head /><ul>{list.slice((cur - 1) * PAGE, cur * PAGE).map(u => <Row key={u.id} u={u} onOpen={() => onOpen(u.id)} />)}</ul></Card>
            {pages > 1 && <Pager page={cur} pages={pages} setPage={n => { setPage(n); document.querySelector("main")?.scrollTo({ top: 0 }); }} from={(cur - 1) * PAGE + 1} to={Math.min(cur * PAGE, list.length)} total={list.length} />}
          </>)}
      </div>
    </>
  );
}

function Detail({ id, onBack, go }: { id: string; onBack: () => void; go: Nav }) {
  const u = useVendor().updates.find(x => x.id === id);
  if (!u) return <PageHeader title="Request not found" right={<Btn variant="secondary" onClick={onBack}>Back</Btn>} />;
  const retry = u.status === "Rejected" || u.status === "Suspended";
  return (
    <>
      <PageHeader title={`Case ${u.id}`} sub={u.title} right={<Btn variant="secondary" onClick={onBack}><ArrowLeft className="w-3.5 h-3.5" aria-hidden />Back</Btn>} />
      <div className="p-6 flex flex-col gap-5">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <Card className="px-5 py-4"><p className="text-xs text-[#6b7c8e]">Status</p><div className="mt-1.5"><TonePill tone={TONE[u.status]}>{u.status}</TonePill></div></Card>
          {([["Area", u.area], ["Submitted", fmtDate(u.submittedAt)], ["Fields changed", String(u.changes.length)]] as const).map(([k, v]) => <Card key={k} className="px-5 py-4"><p className="text-xs text-[#6b7c8e]">{k}</p><p className="text-lg font-extrabold text-[#0f1f38] mt-0.5">{v}</p></Card>)}
        </div>
        {u.note && (
          <div className={`rounded-lg border px-4 py-3 text-xs flex items-center gap-3 flex-wrap ${u.status === "Rejected" ? "border-[#f2c6c2] bg-[#fdf1f0] text-[#9c1f18]" : "border-[#f1de9b] bg-[#fffaea] text-[#7a5200]"}`} role="status">
            <span className="flex-1 min-w-[240px]"><b>{u.status === "Rejected" ? "Why it was rejected: " : "What UNICEF needs: "}</b>{u.note}</span>
            {retry && <Btn size="sm" variant="secondary" onClick={() => go("profile")}>Submit a new request</Btn>}
          </div>)}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 items-start">
          <Card className="overflow-hidden">
            <CardHead title="What you asked to change" />
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-sm">
                <thead><tr className="bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]"><th className="text-left px-5 py-2.5">Field</th><th className="text-left px-5 py-2.5">Before</th><th className="text-left px-5 py-2.5">Requested</th></tr></thead>
                <tbody>{u.changes.map(c => <tr key={c.label} className="border-t border-[rgba(0,0,0,0.07)]"><td className="px-5 py-3 font-semibold text-[#1a2942]">{c.label}</td><td className="px-5 py-3 text-[#6b7c8e] line-through decoration-[#b6c3d0]">{c.from}</td><td className="px-5 py-3 font-semibold text-[#0b5878]">{c.to}</td></tr>)}</tbody>
              </table>
            </div>
            {(u.proof || u.reason) && (
              <div className="px-5 py-4 border-t border-[rgba(0,0,0,0.07)] flex flex-col gap-2 text-sm">
                {u.proof && <p className="flex items-center gap-2"><FileText className="w-4 h-4 text-[#1cabe2]" aria-hidden /><span className="text-xs text-[#888]">Supporting document</span><b className="text-[#1a2942] break-all">{u.proof}</b></p>}
                {u.reason && <p><span className="text-xs text-[#888]">Your reason: </span>{u.reason}</p>}
              </div>)}
          </Card>
          <Card>
            <CardHead title="History" />
            <ol className="px-6 py-5 border-l-2 border-[#e1e8f0] ml-6 my-2">
              {[...u.history].reverse().map((h, k) => <li key={k} className="relative pl-5 pb-4 last:pb-0"><span className="absolute -left-[31px] top-1 w-3 h-3 rounded-full border-2 border-white bg-[#1cabe2]" aria-hidden /><time className="block text-[11px] text-[#888]">{fmtDateTime(h.at)}</time><span className="text-sm text-[#1a2942]">{h.text}</span></li>)}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function DataUpdates({ tab, focus, go }: { tab: string; focus: string | null; go: Nav }) {
  const [sel, setSel] = useState<string | null>(focus);
  useEffect(() => setSel(focus), [focus, tab]);
  const open = (id: string) => { setSel(id); document.querySelector("main")?.scrollTo({ top: 0 }); };
  if (sel) return <Detail id={sel} go={go} onBack={() => { setSel(null); if (focus) go("dataupdates", null, tab); }} />;
  if (TABS[tab]) return <List tab={tab} onOpen={open} go={go} />;
  return <Overview onOpen={open} go={go} />;
}
