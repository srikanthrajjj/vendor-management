import { FileText, Download } from "lucide-react";
import { Opp, fmtDate } from "./store";
import { Card, CardHead, downloadText } from "./ui";

/** Facts and Terms of Reference for an advertisement. Shared by the vendor and Hiring Manager views. */
export function AdFacts({ o }: { o: Opp }) {
  const rows: [string, string][] = [
    ["Reference", o.no], ["Location", o.loc], ["Contract type", o.contractType || o.type],
    ["Closing date", fmtDate(o.deadline)], ["Working arrangement", o.arrangement || ""],
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-[rgba(0,0,0,0.06)] border-t border-[rgba(0,0,0,0.06)]">
      {rows.filter(r => r[1]).map(([k, v]) => <div key={k} className="bg-white px-5 py-3.5 min-w-0"><p className="text-[11px] text-[#888]">{k}</p><p className="text-sm font-semibold text-[#1a2942] break-words">{v}</p></div>)}
    </div>
  );
}

const Paras = ({ text }: { text: string }) => <>{text.split(/\n{2,}|\n/).filter(Boolean).map((t, i) => <p key={i} className="text-sm text-[#333] leading-relaxed mb-3 last:mb-0">{t}</p>)}</>;

export function AdTerms({ o }: { o: Opp }) {
  const reqs = (o.requirements || "").split("\n").map(x => x.trim()).filter(Boolean);
  if (!o.background && !o.purpose && !reqs.length && !o.torFile && !o.remarks) return null;
  return (
    <Card>
      <CardHead title="Terms of reference" sub="Read these before you prepare your response." />
      <div className="px-5 py-4 flex flex-col gap-5 max-w-[80ch]">
        {o.background && <section><h3 className="text-xs font-bold text-[#1a2942] mb-1.5">Background</h3><Paras text={o.background} /></section>}
        {o.purpose && <section><h3 className="text-xs font-bold text-[#1a2942] mb-1.5">Purpose of the assignment</h3><Paras text={o.purpose} /></section>}
        {reqs.length > 0 && <section><h3 className="text-xs font-bold text-[#1a2942] mb-1.5">Minimum requirements</h3><ul className="list-disc pl-5 text-sm text-[#333] leading-relaxed flex flex-col gap-1">{reqs.map((r, i) => <li key={i}>{r}</li>)}</ul></section>}
        {o.torFile && (
          <button type="button" onClick={() => downloadText(o.torFile!, `Terms of reference\n${o.no}\n${o.title}\n\n(Prototype file. The full TOR would be attached here.)\n`)}
            className="self-start inline-flex items-center gap-2 rounded-lg border border-[rgba(0,0,0,0.12)] px-3.5 py-2.5 text-sm font-semibold text-[#0b6d96] hover:bg-[#f4f9fc] focus-visible:outline-2 focus-visible:outline-[#1cabe2]">
            <FileText className="w-4 h-4" aria-hidden />{o.torFile}<Download className="w-3.5 h-3.5 ml-1" aria-hidden />
          </button>)}
        {o.remarks && <section className="rounded-lg bg-[#f4f9fc] px-4 py-3"><h3 className="text-xs font-bold text-[#1a2942] mb-1.5">Remarks</h3><Paras text={o.remarks} /></section>}
      </div>
    </Card>
  );
}
