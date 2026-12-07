import { useEffect, useRef, useState } from "react";
import { FileText, Upload, X, AlertCircle, Download } from "lucide-react";
import {
  DOCS, VENDOR, Opp, Resp, addDays, attachProfileDocs, canEdit, checklist, docState, fmtDate, fmtDateTime, fmtIso, fmtSize, isClosed,
  removeDoc, saveDraft, setDoc, setDocValidity, startResponse, submitResponse,
} from "./store";
import { Btn, Card, CardHead, Nav, CYAN, downloadText, ok, fail } from "./ui";

function downloadTemplate(name: string, label: string) {
  downloadText(name, `${label}\n\nVendor name: ____________________\nDate: ____________________\nAuthorised signatory: ____________________\n\n(Prototype template. Replace with the official UNICEF form.)\n`);
}
const STATE_CLS = { Active: "bg-[#dff3e8] text-[#00693a]", "Due for update": "bg-[#fff4cf] text-[#8a5a00]", Expired: "bg-[#fbe3e1] text-[#b3261e]" };

const ALLOWED = /\.(pdf|docx?|xlsx?|png|jpe?g)$/i;

/* Read-only list of the documents on a submitted response */
function DocsSummary({ o, r }: { o: Opp; r: Resp }) {
  return (
    <ul className="text-xs divide-y divide-[rgba(0,0,0,0.06)] border border-[rgba(0,0,0,0.08)] rounded-lg">
      {o.docs.map(d => { const f = r.docs[d]; return (
        <li key={d} className="flex items-center gap-3 px-3 py-2.5">
          <FileText className="w-4 h-4 text-[#999] flex-shrink-0" aria-hidden />
          <span className="flex-1 min-w-0"><span className="font-semibold text-[#1a2942]">{DOCS[d].label}</span>{!DOCS[d].mandatory && <span className="text-[#999]"> (optional)</span>}</span>
          {f ? <span className="text-[#555] break-all text-right">{f.name} · {fmtSize(f.size)}</span> : <span className="text-[#aaa]">Not attached</span>}
        </li>); })}
    </ul>
  );
}

/* Shown in the right rail while a response can be edited */
export function HowTo() {
  return (
    <Card className="p-5 mt-4">
      <h2 className="text-sm font-bold text-[#1a2942] mb-2">How to attach &amp; submit documents</h2>
      <ol className="list-decimal pl-4 text-xs text-[#555] flex flex-col gap-1.5">
        <li>Review the requirements on the Details tab.</li>
        <li>Upload each document with its Upload button, or drag a file onto its row (max 10 MB).</li>
        <li>Save the draft any time and return later.</li>
        <li>Confirm the statement and submit once every mandatory document is attached.</li>
        <li>You can replace any document before submitting.</li>
      </ol>
    </Card>
  );
}

export default function ResponseTab({ o, r, go }: { o: Opp; r?: Resp; go: Nav }) {
  const [agree, setAgree] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const fileRef = useRef<Record<string, HTMLInputElement | null>>({});
  const hasR = !!r;
  useEffect(() => { if (hasR) attachProfileDocs(o.id); }, [hasR, o.id]);

  if (!r) {
    return (
      <Card>
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-semibold text-[#1a2942]">You have not started a response yet</p>
          <p className="text-xs text-[#888] mt-1 mb-4">Starting creates a draft you can save and finish later.</p>
          <Btn disabled={isClosed(o)} onClick={() => startResponse(o.id)}>{isClosed(o) ? "Closed" : "Start response"}</Btn>
        </div>
      </Card>
    );
  }

  const checks = checklist(o, r);
  const failing = checks.filter(c => !c.ok);
  const edit = canEdit(r);
  const reqDocs = o.docs.filter(d => DOCS[d].mandatory);
  const have = reqDocs.filter(d => r.docs[d]).length;

  function pick(d: string, file?: File) {
    if (!file) return;
    if (file.size > 10 * 1048576) return fail("File is larger than 10 MB");
    if (!ALLOWED.test(file.name)) return fail("Unsupported file type. Use PDF, Word, Excel or an image.");
    setDoc(o.id, d, { name: file.name, size: file.size }); setSavedAt(new Date().toISOString());
    ok(`${DOCS[d].label} uploaded`);
  }
  function submit() {
    const ref = submitResponse(o.id);
    ok(`Your response has been submitted. Reference: ${ref}. The Hiring Manager will review it and may contact you through Clarifications.`, 9000);
    setAgree(false);
  }

  const banner = {
    Draft: ["border-[#bfe6f6] bg-[#eef9fd] text-[#0b5878]", `Draft. Not yet submitted${savedAt ? ` · saved ${fmtDateTime(savedAt)}` : ""}. Changes are saved as you type.`],
    Applied: ["border-[#cfd6ef] bg-[#f0f3fb] text-[#2d3f86]", `Submitted on ${r.submittedAt ? fmtDateTime(r.submittedAt) : ""} · Reference ${r.ref}. Editing is locked unless the Hiring Manager requests clarification.`],
    "Under Review": ["border-[#f1de9b] bg-[#fffaea] text-[#7a5200]", "Your response is under review. Editing is locked. Use Clarifications to ask a question."],
    "Need Clarification": ["border-[#f4c9ae] bg-[#fff3ec] text-[#9a3a08]", `The Hiring Manager needs clarification${r.replyBy ? ` by ${fmtDate(r.replyBy)}` : ""}. Read Clarifications, update your documents, then resubmit.`],
    Awarded: ["border-[#bfe3cf] bg-[#effaf3] text-[#00693a]", "Congratulations. This opportunity was awarded to you. Your contract is in My Contracts."],
    "Not Awarded": ["border-[#f2c6c2] bg-[#fdf1f0] text-[#9c1f18]", "Thank you for applying. Your proposal was not selected for this opportunity."],
  }[r.status];

  return (
    <div className="flex flex-col">
      <div className={`rounded-lg border px-4 py-3 text-xs mb-4 flex gap-2 items-start ${banner[0]}`} role="status">
        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-px" aria-hidden /><span>{banner[1]}</span>
        {r.status === "Need Clarification" && <button className="ml-auto font-semibold underline whitespace-nowrap" onClick={() => go("opportunities", o.id, "clarifications")}>Open clarifications</button>}
      </div>

      {!edit ? (
        <Card><CardHead title="Your submitted response" sub={r.ref ? `Reference ${r.ref}` : undefined} /><div className="p-5"><DocsSummary o={o} r={r} /></div></Card>
      ) : (
        <>
          {failing.length > 0 && (
            <div role="alert" className="rounded-lg border border-[#f1de9b] bg-[#fffaea] text-[#7a5200] px-4 py-3 text-xs mb-4 flex gap-2 items-start">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-px" aria-hidden />
              <span><b>Complete all documents before you submit.</b> Still needed: {failing.map(c => c.label.replace(/ (attached|resubmitted)$/, "")).join(", ")}.</span>
            </div>)}
          <Card className="mb-4">

            {(
              <>
                <CardHead title="Document upload" sub="Attach each required document. PDF, Word, Excel or image, up to 10 MB."
                  right={<div className="text-right text-xs"><span className="font-semibold text-[#1a2942]">{have} of {reqDocs.length}</span> <span className="text-[#888]">mandatory attached</span>
                    <div className="h-1.5 w-36 bg-[#e8eff7] rounded-full mt-1.5 overflow-hidden"><div className="h-full" style={{ width: `${reqDocs.length ? (have / reqDocs.length) * 100 : 0}%`, backgroundColor: CYAN }} /></div></div>} />
                <div className="p-5 flex flex-col gap-3">
                  {o.docs.map(d => { const def = DOCS[d], f = r.docs[d]; return (
                    <div key={d}
                      onDragOver={e => { e.preventDefault(); setDrag(d); }} onDragLeave={() => setDrag(null)}
                      onDrop={e => { e.preventDefault(); setDrag(null); pick(d, e.dataTransfer.files[0]); }}
                      className={`grid grid-cols-1 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_212px] gap-x-5 gap-y-2 items-center rounded-lg border-[1.5px] border-dashed px-4 py-3 ${drag === d ? "border-[#1cabe2] bg-[#eef9fd]" : r.flags?.[d] ? "border-[#e0a08a] bg-[#fff6f2]" : "border-[rgba(0,0,0,0.14)]"}`}>
                      <div>
                        <span className={`inline-block mb-1 whitespace-nowrap text-[10px] font-semibold rounded-full px-2 py-0.5 ${def.mandatory ? "bg-[#fde6d8] text-[#b4440c]" : "bg-[#eef1f5] text-[#5c7490]"}`}>{def.mandatory ? "Mandatory" : "Optional"}</span>
                        {r.flags?.[d] && <span className="inline-block mb-1 ml-1.5 whitespace-nowrap text-[10px] font-semibold rounded-full px-2 py-0.5 bg-[#fbe3e1] text-[#b3261e]">Resubmission requested</span>}
                        {f?.fromProfile && <span className="inline-block mb-1 ml-1.5 whitespace-nowrap text-[10px] font-semibold rounded-full px-2 py-0.5 bg-[#e3f4fb] text-[#0b6d96]">From profile</span>}
                        {!r.flags?.[d] && (f || def.mandatory) && <span className={`inline-block mb-1 ml-1.5 whitespace-nowrap text-[10px] font-semibold rounded-full px-2 py-0.5 ${f ? "bg-[#dff3e8] text-[#00693a]" : "bg-[#fbe3e1] text-[#b3261e]"}`}>{f ? "Completed" : "Incomplete"}</span>}
                        <p className="text-sm font-semibold text-[#1a2942]">{def.label}</p>
                        {r.flags?.[d] ? <p className="text-xs text-[#b3261e] mt-0.5">Hiring Manager: {r.flags[d]}</p> : <p className="text-xs text-[#888] mt-0.5">{def.hint}</p>}
                        {def.template && <button type="button" onClick={() => downloadTemplate(def.template!, def.label)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0b6d96] hover:underline focus-visible:outline-2 focus-visible:outline-[#1cabe2]"><Download className="w-3 h-3" aria-hidden />Download template</button>}
                      </div>
                      <div className="text-xs min-w-0">
                        {f ? <div className="flex items-start gap-2"><FileText className="w-4 h-4 mt-px flex-shrink-0" style={{ color: CYAN }} aria-hidden /><span className="min-w-0"><b className="text-[#1a2942] break-all">{f.name}</b><br /><span className="text-[#888]">{fmtSize(f.size)} · {f.fromProfile ? "Fetched from your profile" : `Uploaded ${fmtDateTime(f.at)}`}</span></span></div>
                          : <span className="text-[#999]">No file yet. Drop one here.</span>}
                        {f && def.validity && (() => { const st = docState(f); return (
                          <div className="mt-2 flex flex-wrap items-end gap-2">
                            <label className="text-[10px] text-[#888]">Valid from<input type="date" aria-label={`${def.label} valid from`} disabled={!edit} value={f.validFrom || ""} max={f.validTo || undefined} onChange={e => setDocValidity(o.id, d, e.target.value, f.validTo || "")} className="block mt-0.5 rounded border border-[rgba(0,0,0,0.2)] px-1.5 py-1 text-xs text-[#1a2942] bg-white" /></label>
                            <label className="text-[10px] text-[#888]">Valid to{def.mandatory ? " *" : ""}<input type="date" aria-label={`${def.label} valid to`} disabled={!edit} value={f.validTo || ""} min={f.validFrom || undefined} onChange={e => setDocValidity(o.id, d, f.validFrom || "", e.target.value)} className="block mt-0.5 rounded border border-[rgba(0,0,0,0.2)] px-1.5 py-1 text-xs text-[#1a2942] bg-white" /></label>
                            {st && <span className={`mb-1 text-[10px] font-semibold rounded-full px-2 py-0.5 ${STATE_CLS[st]}`}>{st}</span>}
                          </div>); })()}
                      </div>
                      <div className="flex items-center gap-2 md:justify-end">
                        <input ref={el => { fileRef.current[d] = el; }} type="file" className="sr-only" id={"u-" + d} accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={e => { pick(d, e.target.files?.[0]); e.target.value = ""; }} />
                        {f && !(def.profileFile && def.mandatory) && <Btn size="sm" variant="ghost" aria-label={`Remove ${def.label}`} onClick={() => removeDoc(o.id, d)}><X className="w-3 h-3" aria-hidden />Remove</Btn>}
                        <Btn size="sm" variant="secondary" className="min-w-[92px]" onClick={() => fileRef.current[d]?.click()}><Upload className="w-3 h-3" aria-hidden />{f ? "Replace" : "Upload"}</Btn>
                      </div>
                    </div>); })}
                </div>
                <div className="px-5 pb-5">
                  <label className="flex items-start gap-2.5 text-xs text-[#444] cursor-pointer rounded-lg bg-[#f4f9fc] px-4 py-3">
                    <input type="checkbox" className="mt-0.5 accent-[#1cabe2] w-4 h-4" checked={agree} onChange={e => setAgree(e.target.checked)} />
                    <span>I confirm the documents are accurate and that I am authorised to submit this response as <b>{VENDOR.name}</b> for {VENDOR.company}.</span>
                  </label>
                </div>
              </>
            )}

          </Card>

          {/* Sticky action bar */}
          <div className="sticky bottom-4 px-5 py-3 bg-white rounded-xl border border-[rgba(0,0,0,0.08)] flex items-center gap-3 flex-wrap z-10" style={{ boxShadow: "0 4px 18px rgba(20,90,140,0.14)" }}>
            <span className="text-xs text-[#888] mr-auto" aria-live="polite">{failing.length > 0 ? `Upload ${failing.length} more document${failing.length > 1 ? "s" : ""} to submit` : savedAt ? `Saved ${fmtDateTime(savedAt)}` : "Changes are saved as you type"}</span>
            <Btn variant="secondary" onClick={() => { saveDraft(o.id); setSavedAt(new Date().toISOString()); ok("Draft saved"); }}>Save draft</Btn>
            <Btn disabled={failing.length > 0 || !agree} onClick={submit}>{r.status === "Need Clarification" ? "Resubmit response" : "Submit response"}</Btn>
          </div>
        </>
      )}
    </div>
  );
}
