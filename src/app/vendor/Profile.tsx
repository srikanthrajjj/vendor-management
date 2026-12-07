import { ReactNode, createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FileText, Lock, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { addDataUpdate, fmtDate, fmtSize } from "./store";
import { Btn, Card, Field, Empty, inputCls, ok, fail } from "./ui";

/* ───────── Data ───────── */
type Info = { vendorId: string; vendorName: string; category: string; title: string; firstName: string; lastName: string; dob: string; gender: string; nationality: string; residence: string; language: string; taxId: string };
type ContactInfo = { email: string; phone: string; altPhone: string; address: string; city: string; postal: string; country: string };
type Exp = { id: string; role: string; org: string; from: string; to: string; desc: string };
type Edu = { id: string; degree: string; institution: string; year: string; country: string };
type Skill = { id: string; name: string; level: string };
type PDoc = { id: string; name: string; kind: string; size: number; at: string; status: "Verified" | "Pending" };
type Profile = { info: Info; contact: ContactInfo; exp: Exp[]; edu: Edu[]; skills: Skill[]; docs: PDoc[] };

const iso = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const DEFAULT: Profile = {
  info: { vendorId: "V-100482", vendorName: "Shirin Haghi", category: "Individual Consultants", title: "Ms", firstName: "Shirin", lastName: "Haghi", dob: "1988-04-12", gender: "Female", nationality: "Indian", residence: "India", language: "English", taxId: "ABCPH1234K" },
  contact: { email: "shirin.haghi@smileventures.example", phone: "+91 98765 43210", altPhone: "", address: "EV-137 Sage Lane", city: "Bengaluru", postal: "560001", country: "India" },
  exp: [
    { id: "e1", role: "Senior Procurement Consultant", org: "Smile Ventures Pvt Ltd", from: "2021-03", to: "", desc: "Leads tender preparation and contract delivery for health and education supply programmes." },
    { id: "e2", role: "Programme Officer, Supply", org: "Water Access Trust", from: "2016-06", to: "2021-02", desc: "Managed procurement of water and sanitation equipment across 14 districts." },
  ],
  edu: [
    { id: "d1", degree: "MBA, Supply Chain Management", institution: "Indian Institute of Management Bangalore", year: "2014", country: "India" },
    { id: "d2", degree: "B.Sc. Economics", institution: "University of Delhi", year: "2010", country: "India" },
  ],
  skills: [
    { id: "s1", name: "Procurement", level: "Expert" }, { id: "s2", name: "Contract management", level: "Expert" },
    { id: "s3", name: "Vendor evaluation", level: "Intermediate" }, { id: "s4", name: "Supply chain analytics", level: "Intermediate" },
  ],
  docs: [
    { id: "p1", name: "Company-Registration-Certificate.pdf", kind: "Company registration", size: 480000, at: iso(120), status: "Verified" },
    { id: "p2", name: "Tax-Compliance-Certificate.pdf", kind: "Tax compliance", size: 520000, at: iso(120), status: "Verified" },
    { id: "p3", name: "National-ID.pdf", kind: "Identity proof", size: 310000, at: iso(14), status: "Pending" },
  ],
};

const KEY = "vendor-profile-v2";
function loadProfile(): Profile { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch { /* ignore */ } return DEFAULT; }
let pstate: Profile = loadProfile();
const psubs = new Set<() => void>();
function commitP(fn: (p: Profile) => void) {
  const next = structuredClone(pstate); fn(next); pstate = next;
  try { localStorage.setItem(KEY, JSON.stringify(pstate)); } catch { /* ignore */ }
  psubs.forEach(f => f());
}
const useProfile = () => useSyncExternalStore(cb => { psubs.add(cb); return () => { psubs.delete(cb); }; }, () => pstate, () => pstate);
const uid = () => Math.random().toString(36).slice(2, 8);
/** Every change becomes a data-update case, tracked under My Data Updates. */
type Change = { label: string; from: string; to: string };
const raise = (title: string, area: string, changes: Change[], extra?: { proof?: string; reason?: string; instant?: boolean }) => {
  const id = addDataUpdate({ title, area, changes, ...extra });
  ok(extra?.instant ? `Your changes are applied. Case number: ${id}. See it in My Data Updates.` : `Your request has been submitted. Case number: ${id}. Track it in My Data Updates.`, 8000);
  return id;
};
const monthLabel = (m: string) => m ? new Date(m + "-01").toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "";

/* ───────── Shared UI ───────── */
/** One-line description shown under the page title (the sidebar already says where you are). */
export const PROFILE_SUB: Record<string, string> = {
  "Profile Information": "Your details, experience, education and skills in one place.",
  "Basic Information": "Your personal, address and contact details as they appear on contracts.",
  Experience: "Roles that show your background in procurement and delivery.",
  Education: "Degrees and qualifications.",
  "Professional Skills": "Skills help Hiring Managers see where you fit.",
  Banking: "Manage the accounts used to receive payments. At least one active account is required.",
  "Supporting Documents": "Documents here can be reused in applications with “Use from profile”.",
};

/** Renders its children into the page header's action slot (top right), so cards carry content only. */
const SlotCtx = createContext("profile-actions");
export function HeaderAction({ children }: { children: ReactNode }) {
  const slot = useContext(SlotCtx);
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => { setEl(document.getElementById(slot)); }, [slot]);
  return el ? createPortal(children, el) : null;
}

function Modal({ title, onClose, onSave, children, saveLabel = "Save", saveDisabled = false, wide = false }: { title: string; onClose: () => void; onSave: () => void; children: ReactNode; saveLabel?: string; saveDisabled?: boolean; wide?: boolean }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.45)" }} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`bg-white rounded-xl shadow-2xl ${wide ? "w-[720px]" : "w-[560px]"} max-w-full max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(0,0,0,0.08)]"><h2 className="text-base font-bold text-[#1a2942]">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-[#f0f4f8] text-[#888]"><X className="w-4 h-4" /></button></div>
        <div className="px-6 py-5 overflow-y-auto no-scrollbar flex flex-col gap-4">{children}</div>
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-[rgba(0,0,0,0.08)] bg-[#fafbfc]"><Btn variant="secondary" onClick={onClose}>Cancel</Btn><Btn disabled={saveDisabled} onClick={onSave}>{saveLabel}</Btn></div>
      </div>
    </div>
  );
}

function TextField({ id, label, value, onChange, required, type = "text", error, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; required?: boolean; type?: string; error?: boolean; placeholder?: string }) {
  return (
    <Field label={label} required={required} htmlFor={id} error={error ? "This field is required." : undefined}>
      <input id={id} type={type} className={inputCls(error)} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
    </Field>
  );
}
function SelectField({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return <Field label={label} htmlFor={id}><select id={id} className={inputCls()} value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></Field>;
}

/* ───────── Basic Information / Contact: master-data change request ─────────
   Left: what UNICEF holds today (read-only). Right: type a new value only where something changes; a blank box means "no change".
   Locked fields are managed by UNICEF. Sensitive fields (name, date of birth, tax ID) need a supporting document.
   Nothing is sent until the change summary has been reviewed. */
type FieldDef<T> = { key: keyof T & string; label: string; group: string; type?: string; options?: string[]; locked?: boolean; lockNote?: string; proof?: boolean; instant?: boolean };
function FormSection<T extends Record<string, string>>({ title, area, value, fields, apply }: { title: string; area: string; value: T; fields: FieldDef<T>[]; apply: (p: Profile, v: T) => void }) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [reason, setReason] = useState("");
  const [proof, setProof] = useState<string | null>(null);
  const proofInput = useRef<HTMLInputElement>(null);
  const groups = [...new Set(fields.map(f => f.group))];
  const show = (f: FieldDef<T>, v: string) => (f.type === "date" && v ? fmtDate(v) : v || "—");
  const val = (f: FieldDef<T>) => (draft[f.key] ?? "").trim();
  const changed = fields.filter(f => !f.locked && val(f) && val(f) !== value[f.key]);
  const needsProof = changed.some(f => f.proof);
  const allInstant = changed.length > 0 && changed.every(f => f.instant);
  const reset = () => { setEdit(false); setReview(false); setDraft({}); setReason(""); setProof(null); };
  const pickProof = (f?: File) => {
    if (!f) return;
    if (f.size > 10 * 1048576) return fail("File is larger than 10 MB");
    if (!/\.(pdf|docx?|png|jpe?g)$/i.test(f.name)) return fail("Unsupported file type. Use PDF, Word or an image.");
    setProof(f.name);
  };
  const submit = () => {
    const next = { ...value }; changed.forEach(f => { (next as Record<string, string>)[f.key] = val(f); });
    commitP(p => apply(p, next));
    raise(title, area, changed.map(f => ({ label: f.label, from: show(f, value[f.key]), to: show(f, val(f)) })), { proof: needsProof ? proof ?? undefined : undefined, reason: reason.trim() || undefined, instant: allInstant });
    reset();
  };
  const setField = (f: FieldDef<T>, v: string) => setDraft(d => ({ ...d, [f.key]: v }));
  return (
    <Card className="overflow-hidden">
      {!edit && <HeaderAction><Btn variant="secondary" onClick={() => { setDraft({}); setEdit(true); }}><Pencil className="w-3.5 h-3.5" aria-hidden />Request changes</Btn></HeaderAction>}
      <div className="p-5 flex flex-col gap-7">
        {edit && <p className="text-xs text-[#555] rounded-lg bg-[#f4f9fc] px-4 py-3">Enter a new value only where something has changed. Leave a box empty to keep the current value. <Lock className="inline w-3 h-3 -mt-0.5" aria-hidden /> Locked fields are managed by UNICEF.</p>}
        {groups.map(g => (
          <section key={g} aria-label={g}>
            <h3 className="text-sm font-bold text-[#1a2942] mb-3">{g}</h3>
            {edit && <div className="hidden md:grid grid-cols-2 gap-x-8 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]"><span>Current value</span><span>New value</span></div>}
            <div className={edit ? "flex flex-col gap-3.5" : "grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4"}>
              {fields.filter(f => f.group === g).map(f => {
                if (!edit) return <div key={f.key}><dt className="text-xs text-[#888] flex items-center gap-2">{f.label}{f.lockNote ? <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#8a5a00] bg-[#fff4cf] rounded-full px-2 py-0.5"><Lock className="w-2.5 h-2.5" aria-hidden />{f.lockNote}</span> : f.locked && <Lock className="w-3 h-3" aria-label="Managed by UNICEF" />}</dt><dd className="text-sm font-medium text-[#1a2942] mt-0.5 break-words">{show(f, value[f.key])}</dd></div>;
                const isChanged = changed.includes(f), same = !f.locked && val(f) && val(f) === value[f.key];
                return (
                  <div key={f.key}>
                    <label htmlFor={"pf-" + f.key} className="text-xs font-medium text-[#1a2942] flex items-center gap-2 mb-1">{f.label}
                      {f.lockNote && <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#8a5a00] bg-[#fff4cf] rounded-full px-2 py-0.5"><Lock className="w-2.5 h-2.5" aria-hidden />{f.lockNote}</span>}
                      {f.proof && !f.locked && <span className="text-[10px] font-semibold text-[#8a5a00] bg-[#fff4cf] rounded-full px-2 py-0.5">Needs proof</span>}
                      {isChanged && <span className="text-[10px] font-semibold text-[#0b5878] bg-[#e1f0fa] rounded-full px-2 py-0.5">Will change</span>}
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1.5">
                      <div className="rounded border border-[rgba(0,0,0,0.12)] bg-[#eef2f6] px-3 py-2 text-sm text-[#37495f] min-h-[38px] break-words" aria-label={`Current ${f.label}`}>{show(f, value[f.key])}</div>
                      {f.locked ? (
                        <div className="flex items-center gap-2 rounded border border-dashed border-[rgba(0,0,0,0.18)] px-3 py-2 text-xs text-[#6b7c8e] min-h-[38px]"><Lock className="w-3.5 h-3.5 flex-shrink-0" aria-hidden />{f.lockNote ? "Not editable" : "Managed by UNICEF. Contact support to change."}</div>
                      ) : (
                        <div>
                          <div className="relative">
                            {f.options ? (
                              <select id={"pf-" + f.key} className={inputCls() + (isChanged ? " !border-[#1cabe2] !bg-[#f4fbff]" : "")} value={draft[f.key] ?? ""} onChange={e => setField(f, e.target.value)}>
                                <option value="">No change</option>{f.options.map(o => <option key={o}>{o}</option>)}
                              </select>
                            ) : (
                              <input id={"pf-" + f.key} type={f.type || "text"} className={inputCls() + (isChanged ? " !border-[#1cabe2] !bg-[#f4fbff]" : "") + (draft[f.key] && f.type !== "date" ? " pr-9" : "")}
                                placeholder="Enter new value" value={draft[f.key] ?? ""} onChange={e => setField(f, e.target.value)} />
                            )}
                            {draft[f.key] && f.type !== "date" && !f.options && (
                              <button type="button" aria-label={`Clear new ${f.label}`} onClick={() => setField(f, "")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[#888] hover:bg-[#e8eff7]"><X className="w-3.5 h-3.5" /></button>)}
                          </div>
                          {same && <p className="text-xs text-[#8a5a00] mt-1">Same as the current value, so nothing will change.</p>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
        {edit && (
          <div className="flex items-center gap-3 flex-wrap pt-4 border-t border-[rgba(0,0,0,0.07)]">
            <Btn disabled={changed.length === 0} onClick={() => setReview(true)}>Review changes{changed.length > 0 ? ` (${changed.length})` : ""}</Btn>
            <Btn variant="secondary" onClick={reset}>Cancel</Btn>
            <span className="text-xs text-[#555]" aria-live="polite">{changed.length === 0 ? "Nothing changed yet" : `${changed.length} field${changed.length > 1 ? "s" : ""} changed: ${changed.map(f => f.label).join(", ")}`}</span>
          </div>
        )}
      </div>

      {review && (
        <Modal wide title="Review your change request" saveLabel={allInstant ? "Apply changes" : "Submit request"} saveDisabled={needsProof && !proof} onClose={() => setReview(false)} onSave={submit}>
          <div className="overflow-x-auto no-scrollbar rounded-lg border border-[rgba(0,0,0,0.1)]">
            <table className="w-full text-sm">
              <thead><tr className="bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]"><th className="text-left px-4 py-2.5">Field</th><th className="text-left px-4 py-2.5">Current</th><th className="text-left px-4 py-2.5">New</th></tr></thead>
              <tbody>{changed.map(f => (
                <tr key={f.key} className="border-t border-[rgba(0,0,0,0.07)]"><td className="px-4 py-2.5 font-semibold text-[#1a2942]">{f.label}</td>
                  <td className="px-4 py-2.5 text-[#6b7c8e] line-through decoration-[#b6c3d0]">{show(f, value[f.key])}</td><td className="px-4 py-2.5 font-semibold text-[#0b5878]">{show(f, val(f))}</td></tr>))}</tbody>
            </table>
          </div>
          {needsProof && (
            <div className="rounded-lg border border-[#f1de9b] bg-[#fffaea] px-4 py-3">
              <p className="text-xs font-semibold text-[#7a5200]">Supporting document required</p>
              <p className="text-xs text-[#7a5200] mt-0.5">Changes to {changed.filter(f => f.proof).map(f => f.label.charAt(0).toLowerCase() + f.label.slice(1)).join(", ")} must be backed by an official document, for example a passport, national ID or tax certificate.</p>
              <div className="flex items-center gap-3 mt-2.5 flex-wrap">
                <input ref={proofInput} type="file" className="sr-only" id="chg-proof" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={e => { pickProof(e.target.files?.[0]); e.target.value = ""; }} />
                <Btn size="sm" variant="secondary" onClick={() => proofInput.current?.click()}><Upload className="w-3 h-3" aria-hidden />{proof ? "Replace document" : "Attach document"}</Btn>
                {proof ? <span className="text-xs text-[#1a2942] font-medium break-all flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-[#1cabe2]" aria-hidden />{proof}</span> : <span className="text-xs text-[#7a5200]">Required to submit</span>}
              </div>
            </div>
          )}
          <Field label="Reason for the change (optional)" htmlFor="chg-reason"><textarea id="chg-reason" rows={3} className={inputCls() + " resize-y"} value={reason} onChange={e => setReason(e.target.value)} placeholder="Helps the reviewer approve the request faster." /></Field>
          <p className="text-xs text-[#6b7c8e]">{allInstant ? "These changes apply immediately. A case is kept in My Data Updates for your records." : "Your request is sent to UNICEF for verification. You will receive a case number, and the updated details apply once the request is approved."}</p>
        </Modal>
      )}
    </Card>
  );
}

/* ───────── Experience / Education (add, edit, remove) ───────── */
function ListSection<T extends { id: string }>({ addLabel, what, area, describe, items, empty, render, form, blank, valid, setItems }: {
  addLabel: string; what: string; area: string; describe: (x: T) => string; items: T[]; empty: string; render: (x: T) => ReactNode;
  form: (d: T, set: (p: Partial<T>) => void, tried: boolean) => ReactNode; blank: () => T; valid: (d: T) => boolean; setItems: (p: Profile, list: T[]) => void;
}) {
  const [editing, setEditing] = useState<T | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const open = (x: T, nw: boolean) => { setEditing(x); setIsNew(nw); setTried(false); };
  const save = () => {
    setTried(true);
    if (!editing || !valid(editing)) return fail("Complete the highlighted fields.");
    commitP(p => setItems(p, isNew ? [...items, editing] : items.map(i => (i.id === editing.id ? editing : i))));
    const old = items.find(i => i.id === editing.id);
    raise(`${area} ${isNew ? "added" : "updated"}`, area, [{ label: isNew ? `${what} added` : `${what} updated`, from: isNew || !old ? "—" : describe(old), to: describe(editing) }]);
    setEditing(null);
  };
  return (
    <Card className="overflow-hidden">
      <HeaderAction><Btn onClick={() => open(blank(), true)}><Plus className="w-3.5 h-3.5" aria-hidden />{addLabel}</Btn></HeaderAction>
      {items.length === 0 ? <Empty title={empty} /> : (
        <ul>{items.map(x => (
          <li key={x.id} className="flex items-start gap-4 px-5 py-4 border-t first:border-0 border-[rgba(0,0,0,0.07)]">
            <div className="flex-1 min-w-0">{render(x)}</div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {confirm === x.id ? (
                <><span className="text-xs text-[#555] mr-1">Remove?</span>
                  <Btn size="sm" variant="secondary" onClick={() => { commitP(p => setItems(p, items.filter(i => i.id !== x.id))); setConfirm(null); raise(`${area} removed`, area, [{ label: `${what} removed`, from: describe(x), to: "—" }]); }}>Yes</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setConfirm(null)}>No</Btn></>
              ) : (
                <><Btn size="sm" variant="ghost" onClick={() => open(x, false)} aria-label="Edit"><Pencil className="w-3 h-3" aria-hidden />Edit</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setConfirm(x.id)} aria-label="Remove"><Trash2 className="w-3 h-3" aria-hidden />Remove</Btn></>
              )}
            </div>
          </li>))}</ul>
      )}
      {editing && <Modal title={`${isNew ? "Add" : "Edit"} ${what}`} onClose={() => setEditing(null)} onSave={save}>{form(editing, p => setEditing({ ...editing, ...p }), tried)}</Modal>}
    </Card>
  );
}

/* ───────── Skills ───────── */
function SkillsSection({ skills }: { skills: Skill[] }) {
  const [name, setName] = useState(""); const [level, setLevel] = useState("Intermediate");
  const add = () => {
    const n = name.trim(); if (!n) return fail("Enter a skill name.");
    if (skills.some(s => s.name.toLowerCase() === n.toLowerCase())) return fail("That skill is already on your profile.");
    commitP(p => { p.skills.push({ id: uid(), name: n, level }); }); setName(""); raise("Professional skills update", "Professional Skills", [{ label: "Skill added", from: "—", to: `${n} (${level})` }]);
  };
  const tone: Record<string, string> = { Expert: "bg-[#dff3e8] text-[#00693a]", Intermediate: "bg-[#e3f4fb] text-[#0b6d96]", Beginner: "bg-[#eef1f5] text-[#5c7490]" };
  return (
    <Card className="overflow-hidden">
      <div className="p-5 flex flex-col gap-5">
        <form onSubmit={e => { e.preventDefault(); add(); }} className="flex items-end gap-3 flex-wrap">
          <div className="flex-1 min-w-[220px]"><TextField id="sk-name" label="Skill" value={name} onChange={setName} placeholder="e.g. Tender evaluation" /></div>
          <div className="w-44"><SelectField id="sk-level" label="Level" value={level} onChange={setLevel} options={["Beginner", "Intermediate", "Expert"]} /></div>
          <Btn type="submit"><Plus className="w-3 h-3" aria-hidden />Add skill</Btn>
        </form>
        {skills.length === 0 ? <Empty title="No skills added yet" /> : (
          <ul className="flex flex-wrap gap-2">{skills.map(s => (
            <li key={s.id} className="flex items-center gap-2 rounded-full border border-[rgba(0,0,0,0.1)] bg-white pl-3.5 pr-1.5 py-1.5">
              <span className="text-sm font-semibold text-[#1a2942]">{s.name}</span>
              <span className={`text-[11px] font-semibold rounded-full px-2 py-0.5 ${tone[s.level]}`}>{s.level}</span>
              <button aria-label={`Remove ${s.name}`} onClick={() => { commitP(p => { p.skills = p.skills.filter(x => x.id !== s.id); }); raise("Professional skills update", "Professional Skills", [{ label: "Skill removed", from: `${s.name} (${s.level})`, to: "—" }]); }} className="p-1 rounded-full text-[#888] hover:bg-[#f0f4f8]"><X className="w-3 h-3" /></button>
            </li>))}</ul>
        )}
      </div>
    </Card>
  );
}

/* ───────── Supporting documents ───────── */
const DOC_KINDS = ["Company registration", "Tax compliance", "Identity proof", "Certification", "Other"];
function DocsSection({ docs }: { docs: PDoc[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState("Certification");
  const pick = (f?: File) => {
    if (!f) return;
    if (f.size > 10 * 1048576) return fail("File is larger than 10 MB");
    if (!/\.(pdf|docx?|xlsx?|png|jpe?g)$/i.test(f.name)) return fail("Unsupported file type. Use PDF, Word, Excel or an image.");
    commitP(p => { p.docs.unshift({ id: uid(), name: f.name, kind, size: f.size, at: new Date().toISOString(), status: "Pending" }); }); raise("Supporting document added", "Supporting Documents", [{ label: "Document", from: "—", to: f.name }], { proof: f.name });
  };
  return (
    <Card className="overflow-hidden">
      <div className="p-5 border-b border-[rgba(0,0,0,0.07)] flex items-end gap-3 flex-wrap">
        <div className="w-56"><SelectField id="doc-kind" label="Document type" value={kind} onChange={setKind} options={DOC_KINDS} /></div>
        <input ref={input} type="file" className="sr-only" id="doc-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <Btn onClick={() => input.current?.click()}><Upload className="w-3 h-3" aria-hidden />Upload document</Btn>
        <p className="text-xs text-[#888] pb-2.5">PDF, Word, Excel or image, up to 10 MB.</p>
      </div>
      {docs.length === 0 ? <Empty title="No documents uploaded yet" /> : (
        <ul>{docs.map(d => (
          <li key={d.id} className="flex items-center gap-4 px-5 py-3.5 border-t first:border-0 border-[rgba(0,0,0,0.07)]">
            <FileText className="w-5 h-5 text-[#1cabe2] flex-shrink-0" aria-hidden />
            <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-[#1a2942] break-all">{d.name}</p><p className="text-xs text-[#888]">{d.kind} · {fmtSize(d.size)} · uploaded {fmtDate(d.at)}</p></div>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${d.status === "Verified" ? "bg-[#dff3e8] text-[#00693a]" : "bg-[#fff4cf] text-[#8a5a00]"}`}>{d.status}</span>
            <Btn size="sm" variant="ghost" aria-label={`Remove ${d.name}`} onClick={() => { commitP(p => { p.docs = p.docs.filter(x => x.id !== d.id); }); raise("Supporting document removed", "Supporting Documents", [{ label: "Document", from: d.name, to: "—" }]); }}><Trash2 className="w-3 h-3" aria-hidden />Remove</Btn>
          </li>))}</ul>
      )}
    </Card>
  );
}

/* ───────── Router ───────── */
const PROFILE_PARTS = ["Basic Information", "Experience", "Education", "Professional Skills"];
export default function ProfileSection({ name }: { name: string }) {
  if (name !== "Profile Information") return <ProfilePart name={name} />;
  return (
    <div className="flex flex-col gap-8">
      {PROFILE_PARTS.map(n => { const slot = "slot-" + n.replace(/\s/g, ""); return (
        <section key={n} aria-labelledby={slot + "-h"}>
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <h2 id={slot + "-h"} className="text-sm font-bold text-[#1a2942]">{n}</h2>
            <div id={slot} className="flex items-center gap-2" />
          </div>
          <SlotCtx.Provider value={slot}><ProfilePart name={n} /></SlotCtx.Provider>
        </section>); })}
    </div>
  );
}
function ProfilePart({ name }: { name: string }) {
  const p = useProfile();
  if (name === "Basic Information") return (
    <FormSection<Info & ContactInfo> key={name} title="Basic information update" area="Basic Information" value={{ ...p.info, ...p.contact }}
      apply={(pr, v) => {
        pr.info = { vendorId: v.vendorId, vendorName: v.vendorName, category: v.category, title: v.title, firstName: v.firstName, lastName: v.lastName, dob: v.dob, gender: v.gender, nationality: v.nationality, residence: v.residence, language: v.language, taxId: v.taxId };
        pr.contact = { email: v.email, phone: v.phone, altPhone: v.altPhone, address: v.address, city: v.city, postal: v.postal, country: v.country };
      }}
      fields={[
        { group: "Identification", key: "vendorId", label: "Vendor ID", locked: true }, { group: "Identification", key: "vendorName", label: "Vendor name", locked: true },
        { group: "Identification", key: "category", label: "Contract category", locked: true }, { group: "Identification", key: "taxId", label: "Tax ID", instant: true },
        { group: "Personal details", key: "title", label: "Title", options: ["Mr", "Ms", "Mrs", "Dr", "Prof"] }, { group: "Personal details", key: "firstName", label: "First name", proof: true },
        { group: "Personal details", key: "lastName", label: "Last name", proof: true }, { group: "Personal details", key: "gender", label: "Gender", options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
        { group: "Personal details", key: "dob", label: "Date of birth", type: "date", proof: true }, { group: "Personal details", key: "nationality", label: "Nationality" },
        { group: "Personal details", key: "residence", label: "Country of residence" }, { group: "Personal details", key: "language", label: "Preferred language" },
        { group: "Address details", instant: true, key: "address", label: "Address" }, { group: "Address details", instant: true, key: "city", label: "City" },
        { group: "Address details", instant: true, key: "postal", label: "Postal code" }, { group: "Address details", instant: true, key: "country", label: "Country" },
        { group: "Contact details", key: "email", label: "Email", type: "email", locked: true, lockNote: "Can’t be edited" }, { group: "Contact details", key: "phone", label: "Phone" }, { group: "Contact details", key: "altPhone", label: "Alternate phone" }]} />
  );
  if (name === "Experience") return (
    <ListSection<Exp> addLabel="Add experience" what="Experience" area="Experience" describe={x => `${x.role}, ${x.org} (${monthLabel(x.from)} – ${x.to ? monthLabel(x.to) : "Present"})`} items={[...p.exp].sort((x, y) => y.from.localeCompare(x.from))} empty="No experience added yet"
      blank={() => ({ id: uid(), role: "", org: "", from: "", to: "", desc: "" })} valid={d => !!(d.role.trim() && d.org.trim() && d.from)} setItems={(pr, l) => { pr.exp = l; }}
      render={x => (<><p className="text-sm font-bold text-[#1a2942]">{x.role}</p><p className="text-xs text-[#555]">{x.org} · {monthLabel(x.from)} – {x.to ? monthLabel(x.to) : "Present"}</p>{x.desc && <p className="text-xs text-[#777] mt-1.5 max-w-[70ch]">{x.desc}</p>}</>)}
      form={(d, set, t) => (<>
        <TextField id="ex-role" label="Role" required value={d.role} error={t && !d.role.trim()} onChange={v => set({ role: v })} />
        <TextField id="ex-org" label="Organisation" required value={d.org} error={t && !d.org.trim()} onChange={v => set({ org: v })} />
        <div className="grid grid-cols-2 gap-4"><TextField id="ex-from" label="From" type="month" required value={d.from} error={t && !d.from} onChange={v => set({ from: v })} /><TextField id="ex-to" label="To (leave empty if current)" type="month" value={d.to} onChange={v => set({ to: v })} /></div>
        <Field label="Description" htmlFor="ex-desc"><textarea id="ex-desc" rows={3} className={inputCls() + " resize-y"} value={d.desc} onChange={e => set({ desc: e.target.value })} /></Field></>)} />
  );
  if (name === "Education") return (
    <ListSection<Edu> addLabel="Add education" what="Degree" area="Education" describe={x => `${x.degree}, ${x.institution} (${x.year})`} items={[...p.edu].sort((x, y) => y.year.localeCompare(x.year))} empty="No education added yet"
      blank={() => ({ id: uid(), degree: "", institution: "", year: "", country: "" })} valid={d => !!(d.degree.trim() && d.institution.trim() && /^\d{4}$/.test(d.year))} setItems={(pr, l) => { pr.edu = l; }}
      render={x => (<><p className="text-sm font-bold text-[#1a2942]">{x.degree}</p><p className="text-xs text-[#555]">{x.institution}{x.country ? `, ${x.country}` : ""} · {x.year}</p></>)}
      form={(d, set, t) => (<>
        <TextField id="ed-deg" label="Degree or qualification" required value={d.degree} error={t && !d.degree.trim()} onChange={v => set({ degree: v })} />
        <TextField id="ed-inst" label="Institution" required value={d.institution} error={t && !d.institution.trim()} onChange={v => set({ institution: v })} />
        <div className="grid grid-cols-2 gap-4"><TextField id="ed-year" label="Year completed" required placeholder="e.g. 2014" value={d.year} error={t && !/^\d{4}$/.test(d.year)} onChange={v => set({ year: v })} /><TextField id="ed-ctry" label="Country" value={d.country} onChange={v => set({ country: v })} /></div></>)} />
  );
  if (name === "Professional Skills") return <SkillsSection skills={p.skills} />;
  if (name === "Supporting Documents") return <DocsSection docs={p.docs} />;
  return null;
}
