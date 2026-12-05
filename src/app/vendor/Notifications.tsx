import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { Mail, VENDOR, fmtDate, fmtDateTime, markAllRead, markMailRead, markMailsRead, unreadByKind, useVendor } from "./store";
import { Btn, Card, Empty, ListToolbar, Nav, PageHeader, Pager, StatCard, TonePill } from "./ui";

const TABS = { opportunities: "Opportunities", invoices: "Invoices", cases: "Cases" } as const;
type Kind = keyof typeof TABS;
const SUB: Record<Kind, string> = {
  opportunities: "Status changes and Hiring Manager comments on your applications",
  invoices: "Emails about your invoices: received, action needed, approved, paid",
  cases: "Emails about your data update and bank requests",
};
const PAGE = 10;
const FROM = "UNICEF Vendor Portal <no-reply@vendorportal.example>";

/* The email as the vendor received it. */
function Preview({ m, onClose, go }: { m: Mail; onClose: () => void; go: Nav }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onClose]);
  const caseLine = (l: string) => l.startsWith("Case Number:");
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.45)" }} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Email preview" className="bg-white rounded-xl shadow-2xl w-[680px] max-w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(0,0,0,0.08)]">
          <h2 className="text-base font-bold text-[#1a2942]">Email preview</h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-[#f0f4f8] text-[#888]"><X className="w-4 h-4" /></button>
        </div>
        <div className="overflow-y-auto no-scrollbar px-6 py-5">
          <h3 className="text-lg font-bold text-[#1a2942] leading-snug">{m.subject}</h3>
          <dl className="grid grid-cols-[64px_minmax(0,1fr)] gap-y-1 text-xs mt-3 mb-4">
            <dt className="text-[#888]">From</dt><dd className="text-[#1a2942] break-all">{FROM}</dd>
            <dt className="text-[#888]">To</dt><dd className="text-[#1a2942] break-all">{VENDOR.name} &lt;shirin.haghi@smileventures.example&gt;</dd>
            <dt className="text-[#888]">Date</dt><dd className="text-[#1a2942]">{fmtDateTime(m.at)}</dd>
          </dl>
          <div className="rounded-xl border border-[rgba(0,0,0,0.08)] overflow-hidden">
            <div className="bg-[#1cabe2] text-white px-5 py-3 flex items-center justify-between"><span className="text-sm font-bold">Vendor Portal</span><span className="text-[11px] font-semibold uppercase tracking-wider opacity-90">Service notification</span></div>
            <div className="px-5 py-5 flex flex-col gap-3 text-sm text-[#333] bg-[#fbfcfe]">
              <p className="text-xs text-[#888]">[Please do not reply to this message]</p>
              {m.lines.map((l, k) => caseLine(l)
                ? <p key={k}><b>Case Number: </b><span className="font-bold text-[#0b6d96] tabular-nums">{l.replace("Case Number: ", "")}</span></p>
                : <p key={k} className={l === "Kind regards," || l === "UNICEF GSSC Team" ? "m-0 font-medium" : ""}>{l}</p>)}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-[rgba(0,0,0,0.08)] bg-[#fafbfc]">
          {m.link && <Btn onClick={() => { onClose(); go(m.link!.section, m.link!.id, m.link!.tab); }}><ExternalLink className="w-3.5 h-3.5" aria-hidden />Open case {m.caseNo}</Btn>}
          <Btn variant="secondary" onClick={onClose}>Close</Btn>
        </div>
      </div>
    </div>
  );
}

function MailList({ kind, go }: { kind: "invoices" | "cases"; go: Nav }) {
  const s = useVendor();
  const [q, setQ] = useState(""); const [f, setF] = useState("all"); const [page, setPage] = useState(1); const [open, setOpen] = useState<Mail | null>(null);
  useEffect(() => { setQ(""); setF("all"); setPage(1); }, [kind]);
  useEffect(() => setPage(1), [q, f]);
  const pool = s.mails.filter(m => m.kind === kind);
  const list = pool.filter(m => (f === "all" || (f === "unread" ? !m.read : m.read)) && `${m.subject} ${m.caseNo}`.toLowerCase().includes(q.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), cur = Math.min(page, pages);
  const unread = pool.filter(m => !m.read).length;
  const view = (m: Mail) => { markMailRead(m.id); setOpen({ ...m, read: true }); };
  return (
    <>
      <PageHeader title={TABS[kind]} sub={SUB[kind]} right={<Btn variant="secondary" disabled={unread === 0} onClick={() => markMailsRead(kind)}>Mark all read</Btn>} />
      <div className="p-6 flex flex-col gap-5">
        <ListToolbar id="mail-q" q={q} setQ={setQ} placeholder="Search by subject or case number"
          filter={{ label: "Show", value: f, set: setF, options: [["all", "All"], ["unread", `Unread (${unread})`], ["read", "Read"]] }}
          extra={<p className="text-sm text-[#37495f]"><b className="text-[#0f1f38]">{list.length}</b> email{list.length === 1 ? "" : "s"}</p>} />
        {list.length === 0 ? <Card><Empty title={q || f !== "all" ? "No emails match" : "You are all caught up"} /></Card> : (
          <>
            <Card className="overflow-hidden"><ul>{list.slice((cur - 1) * PAGE, cur * PAGE).map(m => (
              <li key={m.id} className="border-t first:border-0 border-[rgba(0,0,0,0.07)]">
                <button onClick={() => view(m)} className="w-full text-left flex items-center gap-4 px-5 py-3.5 hover:bg-[#f8fafc] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1cabe2]">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${m.read ? "bg-transparent border border-[#c5d3de]" : "bg-[#1cabe2]"}`} aria-label={m.read ? "Read" : "Unread"} />
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm truncate ${m.read ? "text-[#37495f]" : "font-bold text-[#0f1f38]"}`}>{m.subject}</span>
                    <span className="block text-xs text-[#6b7c8e] truncate">Case {m.caseNo} · Email · {fmtDate(m.at)}</span>
                  </span>
                  <span className="hidden sm:block"><TonePill tone="ok">Sent</TonePill></span>
                </button>
              </li>))}</ul></Card>
            {pages > 1 && <Pager page={cur} pages={pages} setPage={n => { setPage(n); document.querySelector("main")?.scrollTo({ top: 0 }); }} from={(cur - 1) * PAGE + 1} to={Math.min(cur * PAGE, list.length)} total={list.length} />}
          </>)}
      </div>
      {open && <Preview m={open} go={go} onClose={() => setOpen(null)} />}
    </>
  );
}

function OppList({ go }: { go: Nav }) {
  const s = useVendor();
  return (
    <>
      <PageHeader title="Opportunities" sub={SUB.opportunities} right={<Btn variant="secondary" disabled={!s.notes.some(n => !n.read)} onClick={markAllRead}>Mark all read</Btn>} />
      <div className="p-6">
        <Card className="overflow-hidden">
          {s.notes.length === 0 ? <Empty title="You are all caught up">Updates on your applications show up here.</Empty> : s.notes.map(n => (
            <button key={n.id} onClick={() => go("opportunities", n.opp, n.tab)} className="w-full text-left flex items-center gap-4 px-5 py-3.5 border-b last:border-0 border-[rgba(0,0,0,0.06)] hover:bg-[#f8fafc]">
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${n.read ? "bg-transparent border border-[#c5d3de]" : "bg-[#1cabe2]"}`} aria-label={n.read ? "Read" : "Unread"} />
              <div className="flex-1"><p className={`text-sm ${n.read ? "text-[#37495f]" : "font-bold text-[#0f1f38]"}`}>{n.text}</p><p className="text-xs text-[#6b7c8e]">{fmtDateTime(n.at)}</p></div>
            </button>))}
        </Card>
      </div>
    </>
  );
}

export default function Notifications({ tab, go }: { tab: string; go: Nav }) {
  const s = useVendor(); const u = unreadByKind(s);
  if (tab === "invoices" || tab === "cases") return <MailList kind={tab} go={go} />;
  if (tab === "opportunities") return <OppList go={go} />;
  const recent = [...s.mails].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 5);
  return (
    <>
      <PageHeader title="My Notifications" sub="Everything UNICEF has told you, in one place" />
      <div className="p-6 flex flex-col gap-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="Opportunities" count={u.opps} hint="Unread updates on applications" tone={u.opps ? "alert" : "muted"} onClick={() => go("notifications", null, "opportunities")} />
          <StatCard label="Invoices" count={u.invoices} hint="Unread invoice emails" tone={u.invoices ? "alert" : "muted"} onClick={() => go("notifications", null, "invoices")} />
          <StatCard label="Cases" count={u.cases} hint="Unread data update emails" tone={u.cases ? "alert" : "muted"} onClick={() => go("notifications", null, "cases")} />
        </div>
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[rgba(0,0,0,0.07)]"><h2 className="text-base font-bold text-[#1a2942]">Latest emails</h2></div>
          <ul>{recent.map(m => (
            <li key={m.id} className="border-t first:border-0 border-[rgba(0,0,0,0.07)]">
              <button onClick={() => go("notifications", null, m.kind)} className="w-full text-left flex items-center gap-4 px-5 py-3.5 hover:bg-[#f8fafc]">
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${m.read ? "bg-transparent border border-[#c5d3de]" : "bg-[#1cabe2]"}`} aria-hidden />
                <span className="flex-1 min-w-0"><span className={`block text-sm truncate ${m.read ? "text-[#37495f]" : "font-bold text-[#0f1f38]"}`}>{m.subject}</span><span className="block text-xs text-[#6b7c8e]">{m.kind === "invoices" ? "Invoices" : "Cases"} · {fmtDate(m.at)}</span></span>
              </button>
            </li>))}</ul>
        </Card>
      </div>
    </>
  );
}
