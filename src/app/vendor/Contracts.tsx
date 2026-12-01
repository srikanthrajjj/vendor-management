import { useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Contract, addDays, fmtDate, isActiveContract, useVendor } from "./store";
import { detailsFor } from "./contractData";
import { Btn, Card, CardHead, Empty, PageHeader, inputCls } from "./ui";

const DAY = 864e5;
const PAGE_SIZE = 15;
type Sort = "end-asc" | "end-desc" | "po";

const COLS = "md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,1.7fr)_84px]";

function ContractRow({ c, active, onOpen }: { c: Contract; active: boolean; onOpen: () => void }) {
  const start = new Date(c.start).getTime(), end = new Date(c.end).getTime(), today = addDays(0).getTime();
  const pct = active ? Math.min(100, Math.max(0, ((today - start) / (end - start)) * 100)) : 100;
  const left = Math.round((end - today) / DAY);
  const soon = active && left <= 30;
  const note = active ? (left === 0 ? "Ends today" : `${left} day${left === 1 ? "" : "s"} left`) : `Ended ${Math.abs(left)} day${Math.abs(left) === 1 ? "" : "s"} ago`;
  return (
    <li className={`grid grid-cols-2 ${COLS} gap-x-4 gap-y-1.5 items-center px-5 py-3 border-t first:border-0 border-[rgba(0,0,0,0.07)] hover:bg-[#f8fafc]`}>
      <p className="col-span-1"><button onClick={onOpen} className="text-sm font-bold text-[#0b6d96] tabular-nums underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2] rounded" aria-label={`Open details for PO contract ${c.po}`}>{c.po}</button></p>
      <span className="md:hidden justify-self-end"><Pill active={active} /></span>
      <p className="text-[13px] text-[#37495f] tabular-nums"><span className="md:hidden text-[#8a97a6]">From </span>{fmtDate(c.start)}</p>
      <p className="text-[13px] text-[#37495f] tabular-nums justify-self-end md:justify-self-start"><span className="md:hidden text-[#8a97a6]">Until </span>{fmtDate(c.end)}</p>
      <div className="col-span-2 md:col-span-1 flex items-center gap-3 min-w-0">
        <div className="h-1.5 flex-1 min-w-[60px] rounded-full bg-[#e8eff7] overflow-hidden" role="img" aria-label={active ? `${Math.round(pct)} percent of the validity period has passed` : "Validity period ended"}>
          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: active ? (soon ? "#e87a1e" : "#1cabe2") : "#b6c3d0" }} />
        </div>
        <span className={`text-xs font-semibold whitespace-nowrap ${soon ? "text-[#b4440c]" : active ? "text-[#0b5878]" : "text-[#6b7c8e]"}`}>{note}</span>
      </div>
      <span className="hidden md:block justify-self-end"><Pill active={active} /></span>
    </li>
  );
}

function Pill({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${active ? "bg-[#dff3e8] text-[#00693a]" : "bg-[#eef1f5] text-[#5c7490]"}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{active ? "Active" : "Expired"}
    </span>
  );
}

/* 1 … 4 5 [6] 7 8 … 20 */
function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const lo = Math.max(2, page - 1), hi = Math.min(pages - 1, page + 1);
  if (lo > 2) out.push("…");
  for (let i = lo; i <= hi; i++) out.push(i);
  if (hi < pages - 1) out.push("…");
  out.push(pages);
  return out;
}

function Pager({ page, pages, setPage, from, to, total }: { page: number; pages: number; setPage: (n: number) => void; from: number; to: number; total: number }) {
  const btn = "min-w-9 h-9 px-2 rounded-lg text-sm font-semibold grid place-items-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2] disabled:opacity-40 disabled:cursor-not-allowed";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 flex-wrap">
      <p className="text-sm text-[#37495f]">Showing <b className="text-[#0f1f38]">{from}–{to}</b> of <b className="text-[#0f1f38]">{total}</b></p>
      <div className="flex items-center gap-1">
        <button className={`${btn} text-[#0b5878] hover:enabled:bg-[#e1f0fa]`} disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft className="w-4 h-4" aria-hidden /></button>
        {pageList(page, pages).map((p, i) => p === "…"
          ? <span key={"e" + i} className="px-1 text-[#8a97a6]" aria-hidden>…</span>
          : <button key={p} onClick={() => setPage(p)} aria-current={p === page ? "page" : undefined} aria-label={`Page ${p}`}
              className={`${btn} ${p === page ? "bg-[#1cabe2] text-[#06243a]" : "text-[#3a4a5c] hover:bg-[#e1f0fa]"}`}>{p}</button>)}
        <button className={`${btn} text-[#0b5878] hover:enabled:bg-[#e1f0fa]`} disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight className="w-4 h-4" aria-hidden /></button>
      </div>
    </nav>
  );
}

const money = (n: number, cur: string) => `${cur} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function ContractDetail({ c, active, onBack }: { c: Contract; active: boolean; onBack: () => void }) {
  const d = detailsFor(c);
  const start = new Date(c.start).getTime(), end = new Date(c.end).getTime(), today = addDays(0).getTime();
  const pct = active ? Math.min(100, Math.max(0, ((today - start) / (end - start)) * 100)) : 100;
  const left = Math.round((end - today) / DAY);
  const soon = active && left <= 30;
  const info: [string, string][] = [["Contract type", d.type], ["Issuing office", d.office], ["Delivery location", d.delivery], ["Delivery terms", d.incoterms], ["Payment terms", d.payment], ["Currency", d.currency]];
  return (
    <>
      <PageHeader title={`PO contract ${c.po}`} sub={d.title}
        right={<Btn variant="secondary" onClick={onBack}><ArrowLeft className="w-3.5 h-3.5" aria-hidden />Back to {active ? "active" : "expired"} contracts</Btn>} />
      <div className="p-6 flex flex-col gap-5">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {([["Contract value", money(d.value, d.currency)], ["Valid from", fmtDate(c.start)], ["Valid until", fmtDate(c.end)]] as const).map(([k, v]) => (
            <Card key={k} className="px-5 py-4"><p className="text-xs text-[#6b7c8e]">{k}</p><p className="text-lg font-extrabold text-[#0f1f38] tabular-nums mt-0.5">{v}</p></Card>
          ))}
          <Card className="px-5 py-4">
            <div className="flex items-center justify-between"><p className="text-xs text-[#6b7c8e]">Status</p><Pill active={active} /></div>
            <p className={`text-lg font-extrabold tabular-nums mt-0.5 ${soon ? "text-[#b4440c]" : "text-[#0f1f38]"}`}>{active ? (left === 0 ? "Ends today" : `${left} day${left === 1 ? "" : "s"} left`) : `Ended ${Math.abs(left)} days ago`}</p>
            <div className="h-1.5 rounded-full bg-[#e8eff7] overflow-hidden mt-2"><div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: active ? (soon ? "#e87a1e" : "#1cabe2") : "#b6c3d0" }} /></div>
          </Card>
        </div>

        <Card>
          <CardHead title="Contract information" />
          <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-4">
            {info.map(([k, v]) => <div key={k}><dt className="text-xs text-[#888]">{k}</dt><dd className="text-sm font-medium text-[#1a2942] mt-0.5">{v}</dd></div>)}
          </dl>
        </Card>

        <Card className="overflow-hidden">
          <CardHead title="Line items" />
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-sm">
              <thead><tr className="bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]">
                <th className="text-left px-5 py-2.5">Description</th><th className="text-right px-5 py-2.5">Quantity</th><th className="text-right px-5 py-2.5">Unit price</th><th className="text-right px-5 py-2.5">Total</th></tr></thead>
              <tbody>
                {d.items.map(i => (
                  <tr key={i.description} className="border-t border-[rgba(0,0,0,0.07)]">
                    <td className="px-5 py-3 font-medium text-[#1a2942]">{i.description}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{i.qty.toLocaleString("en-US")}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{money(i.unit, d.currency)}</td>
                    <td className="px-5 py-3 text-right tabular-nums font-semibold">{money(i.total, d.currency)}</td>
                  </tr>))}
                <tr className="border-t-2 border-[rgba(0,0,0,0.12)] bg-[#f8fafc]"><td className="px-5 py-3 font-bold text-[#0f1f38]" colSpan={3}>Contract value</td><td className="px-5 py-3 text-right font-extrabold tabular-nums text-[#0f1f38]">{money(d.value, d.currency)}</td></tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}

export default function Contracts({ tab }: { tab: string }) {
  const s = useVendor();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("end-asc");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<string | null>(null);
  const active = tab !== "expired";

  // New tab, search or sort starts from page 1; sensible default order per tab.
  useEffect(() => { setPage(1); setSort(active ? "end-asc" : "end-desc"); setQ(""); setSel(null); }, [active]);
  useEffect(() => { setPage(1); }, [q, sort]);

  const pool = s.contracts.filter(c => isActiveContract(c) === active);
  const list = pool
    .filter(c => c.po.includes(q.trim()))
    .sort((a, b) => sort === "po" ? a.po.localeCompare(b.po) : (sort === "end-asc" ? 1 : -1) * (+new Date(a.end) - +new Date(b.end)));
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const shown = list.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const go = (n: number) => { setPage(n); document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" }); };

  const opened = sel ? s.contracts.find(c => c.po === sel) : undefined;
  const toTop = () => document.querySelector("main")?.scrollTo({ top: 0 });
  if (opened) return <ContractDetail c={opened} active={isActiveContract(opened)} onBack={() => { setSel(null); toTop(); }} />;

  return (
    <>
      <PageHeader title={active ? "Active Contracts" : "Expired Contracts"} sub={active ? "Purchase order contracts that are currently valid" : "Purchase order contracts past their validity end date"} />
      <div className="p-6 flex flex-col gap-5">
        <Card className="p-4 flex items-center gap-4 flex-wrap">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <label htmlFor="po-search" className="sr-only">Search by PO contract number</label>
            <input id="po-search" className={inputCls() + " pr-9"} placeholder="Search by PO contract number" value={q} onChange={e => setQ(e.target.value)} />
            <Search className="w-4 h-4 text-[#888] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden />
          </div>
          <p className="text-sm text-[#37495f] ml-auto"><b className="text-[#0f1f38]">{list.length}</b>{q ? ` of ${pool.length}` : ""} contract{list.length === 1 && !q ? "" : "s"}</p>
          <div className="flex items-center gap-2">
            <label htmlFor="po-sort" className="text-sm text-[#37495f]">Sort</label>
            <select id="po-sort" className={inputCls() + " !w-auto"} value={sort} onChange={e => setSort(e.target.value as Sort)}>
              <option value="end-asc">Ending soonest</option>
              <option value="end-desc">Ending latest</option>
              <option value="po">PO number</option>
            </select>
          </div>
        </Card>
        {list.length === 0
          ? <Card><Empty title={q ? "No contracts match that number" : `No ${active ? "active" : "expired"} contracts`}>{q ? "Check the PO contract number and try again." : undefined}</Empty></Card>
          : (
            <>
              <Card className="overflow-hidden">
                <div className={`hidden md:grid ${COLS} gap-x-4 px-5 py-2.5 bg-[#f8fafc] border-b border-[rgba(0,0,0,0.07)] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]`}>
                  <span>PO contract number</span><span>Valid from</span><span>Valid until</span><span>Validity</span><span className="text-right">Status</span>
                </div>
                <ul>{shown.map(c => <ContractRow key={c.po} c={c} active={active} onOpen={() => { setSel(c.po); toTop(); }} />)}</ul>
              </Card>
              <Pager page={cur} pages={pages} setPage={go} from={(cur - 1) * PAGE_SIZE + 1} to={Math.min(cur * PAGE_SIZE, list.length)} total={list.length} />
            </>
          )}
      </div>
    </>
  );
}
