import { useState } from "react";
import { Search } from "lucide-react";
import { Contract, fmtIso, isActiveContract, useVendor } from "./store";
import { Card, Empty, PageHeader, inputCls } from "./ui";

function ContractCard({ c, active }: { c: Contract; active: boolean }) {
  return (
    <li className="px-6 py-4 border-t first:border-0 border-[rgba(0,0,0,0.07)] flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#1a2942]">PO Contract number: <span className="tabular-nums">{c.po}</span></p>
        <dl className="mt-1.5 grid grid-cols-[150px_auto] gap-y-0.5 text-xs">
          <dt className="text-[#6b7c8e]">PO validity start date:</dt><dd className="font-medium text-[#1a2942] tabular-nums">{fmtIso(c.start)}</dd>
          <dt className="text-[#6b7c8e]">PO validity end date:</dt><dd className="font-medium text-[#1a2942] tabular-nums">{fmtIso(c.end)}</dd>
        </dl>
      </div>
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${active ? "bg-[#dff3e8] text-[#00693a]" : "bg-[#eef1f5] text-[#5c7490]"}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{active ? "Active" : "Expired"}
      </span>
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
  return (
    <>
      <PageHeader title={active ? "Active Contracts" : "Expired Contracts"} sub={active ? "Purchase order contracts that are currently valid" : "Purchase order contracts past their validity end date"} />
      <div className="p-6">
        <Card>
          <div className="p-5 border-b border-[rgba(0,0,0,0.07)]">
            <label htmlFor="po-search" className="sr-only">Search by PO contract number</label>
            <div className="relative max-w-xl">
              <input id="po-search" className={inputCls() + " pr-9"} placeholder="Search by PO contract number" value={q} onChange={e => setQ(e.target.value)} />
              <Search className="w-4 h-4 text-[#888] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden />
            </div>
          </div>
          {list.length === 0
            ? <Empty title={q ? "No contracts match that number" : `No ${active ? "active" : "expired"} contracts`}>{q ? "Check the PO contract number and try again." : undefined}</Empty>
            : <ul>{list.map(c => <ContractCard key={c.po} c={c} active={active} />)}</ul>}
        </Card>
      </div>
    </>
  );
}
