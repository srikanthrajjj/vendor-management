import { useEffect, useState } from "react";
import { CalendarClock, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Contract, addDays, fmtDate, isActiveContract, useVendor } from "./store";
import { Card, Empty, PageHeader, inputCls } from "./ui";

const DAY = 864e5;
const PAGE_SIZE = 12;
type Sort = "end-asc" | "end-desc" | "po";

function ContractCard({ c, active }: { c: Contract; active: boolean }) {
  const start = new Date(c.start).getTime(), end = new Date(c.end).getTime(), today = addDays(0).getTime();
  const pct = active ? Math.min(100, Math.max(0, ((today - start) / (end - start)) * 100)) : 100;
  const left = Math.round((end - today) / DAY);
  const soon = active && left <= 30;
  return (
    <li className="rounded-xl border border-[rgba(0,0,0,0.08)] bg-white p-5 flex flex-col gap-4 transition-shadow hover:shadow-md" style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.04)" }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]">PO contract number</p>
          <p className="text-xl font-extrabold text-[#0f1f38] tabular-nums leading-tight mt-0.5">{c.po}</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${active ? "bg-[#dff3e8] text-[#00693a]" : "bg-[#eef1f5] text-[#5c7490]"}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{active ? "Active" : "Expired"}
        </span>
      </div>
      <div>
        <div className="h-2 rounded-full bg-[#e8eff7] overflow-hidden" role="img" aria-label={active ? `${Math.round(pct)} percent of the validity period has passed` : "Validity period ended"}>
          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: active ? (soon ? "#e87a1e" : "#1cabe2") : "#b6c3d0" }} />
        </div>
        <div className="flex justify-between mt-2 text-xs">
          <div><p className="text-[#6b7c8e]">Valid from</p><p className="font-semibold text-[#1a2942] tabular-nums">{fmtDate(c.start)}</p></div>
          <div className="text-right"><p className="text-[#6b7c8e]">Valid until</p><p className="font-semibold text-[#1a2942] tabular-nums">{fmtDate(c.end)}</p></div>
        </div>
      </div>
      <p className={`flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-2 ${soon ? "bg-[#fff4cf] text-[#7a5200]" : active ? "bg-[#eef6fb] text-[#0b5878]" : "bg-[#f3f5f8] text-[#5c7490]"}`}>
        <CalendarClock className="w-3.5 h-3.5" aria-hidden />
        {active ? (left === 0 ? "Ends today" : `${left} day${left === 1 ? "" : "s"} remaining${soon ? " · expiring soon" : ""}`) : `Ended ${Math.abs(left)} day${Math.abs(left) === 1 ? "" : "s"} ago`}
      </p>
    </li>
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

export default function Contracts({ tab }: { tab: string }) {
  const s = useVendor();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("end-asc");
  const [page, setPage] = useState(1);
  const active = tab !== "expired";

  // New tab, search or sort starts from page 1; sensible default order per tab.
  useEffect(() => { setPage(1); setSort(active ? "end-asc" : "end-desc"); setQ(""); }, [active]);
  useEffect(() => { setPage(1); }, [q, sort]);

  const pool = s.contracts.filter(c => isActiveContract(c) === active);
  const list = pool
    .filter(c => c.po.includes(q.trim()))
    .sort((a, b) => sort === "po" ? a.po.localeCompare(b.po) : (sort === "end-asc" ? 1 : -1) * (+new Date(a.end) - +new Date(b.end)));
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const shown = list.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const go = (n: number) => { setPage(n); document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" }); };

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
              <ul className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">{shown.map(c => <ContractCard key={c.po} c={c} active={active} />)}</ul>
              <Pager page={cur} pages={pages} setPage={go} from={(cur - 1) * PAGE_SIZE + 1} to={Math.min(cur * PAGE_SIZE, list.length)} total={list.length} />
            </>
          )}
      </div>
    </>
  );
}
