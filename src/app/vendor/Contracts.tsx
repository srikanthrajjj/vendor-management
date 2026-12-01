import { useState } from "react";
import { CalendarClock, Search } from "lucide-react";
import { Contract, addDays, fmtDate, isActiveContract, useVendor } from "./store";
import { Card, Empty, PageHeader, inputCls } from "./ui";

const DAY = 864e5;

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

export default function Contracts({ tab }: { tab: string }) {
  const s = useVendor();
  const [q, setQ] = useState("");
  const active = tab !== "expired";
  const list = s.contracts
    .filter(c => isActiveContract(c) === active && c.po.includes(q.trim()))
    .sort((a, b) => (active ? +new Date(a.end) - +new Date(b.end) : +new Date(b.end) - +new Date(a.end)));
  const total = s.contracts.filter(c => isActiveContract(c) === active).length;
  return (
    <>
      <PageHeader title={active ? "Active Contracts" : "Expired Contracts"} sub={active ? "Purchase order contracts that are currently valid, soonest to end first" : "Purchase order contracts past their validity end date, most recent first"} />
      <div className="p-6 flex flex-col gap-5">
        <Card className="p-4 flex items-center gap-4 flex-wrap">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <label htmlFor="po-search" className="sr-only">Search by PO contract number</label>
            <input id="po-search" className={inputCls() + " pr-9"} placeholder="Search by PO contract number" value={q} onChange={e => setQ(e.target.value)} />
            <Search className="w-4 h-4 text-[#888] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden />
          </div>
          <p className="text-sm text-[#37495f] ml-auto"><b className="text-[#0f1f38]">{list.length}</b>{q ? ` of ${total}` : ""} contract{list.length === 1 && !q ? "" : "s"}</p>
        </Card>
        {list.length === 0
          ? <Card><Empty title={q ? "No contracts match that number" : `No ${active ? "active" : "expired"} contracts`}>{q ? "Check the PO contract number and try again." : undefined}</Empty></Card>
          : <ul className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">{list.map(c => <ContractCard key={c.po} c={c} active={active} />)}</ul>}
      </div>
    </>
  );
}
