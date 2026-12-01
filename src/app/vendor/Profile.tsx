import { ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Briefcase, FileText, GraduationCap, Pencil, Phone, Plus, Sparkles, Trash2, Upload, User, X } from "lucide-react";
import { fmtDate, fmtSize } from "./store";
import { Btn, Card, Field, Empty, inputCls, ok, fail } from "./ui";

/* ───────── Data ───────── */
type Info = { title: string; firstName: string; lastName: string; dob: string; gender: string; nationality: string; residence: string; language: string; taxId: string };
type ContactInfo = { email: string; phone: string; altPhone: string; address: string; city: string; postal: string; country: string };
type Exp = { id: string; role: string; org: string; from: string; to: string; desc: string };
type Edu = { id: string; degree: string; institution: string; year: string; country: string };
type Skill = { id: string; name: string; level: string };
type PDoc = { id: string; name: string; kind: string; size: number; at: string; status: "Verified" | "Pending" };
type Profile = { info: Info; contact: ContactInfo; exp: Exp[]; edu: Edu[]; skills: Skill[]; docs: PDoc[] };

const iso = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const DEFAULT: Profile = {
  info: { title: "Ms", firstName: "Shirin", lastName: "Haghi", dob: "1988-04-12", gender: "Female", nationality: "Indian", residence: "India", language: "English", taxId: "ABCPH1234K" },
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

const KEY = "vendor-profile-v1";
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
const caseNo = () => `VC${Math.floor(100000 + Math.random() * 900000)}`;
const submitted = (what: string) => ok(`Your request to ${what} has been submitted. Case number: ${caseNo()}.`, 8000);
const monthLabel = (m: string) => m ? new Date(m + "-01").toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "";

/* ───────── Shared UI ───────── */
function Head({ Icon, title, sub, right }: { Icon: typeof User; title: string; sub: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[rgba(0,0,0,0.07)] flex-wrap">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg grid place-items-center flex-shrink-0 mt-0.5" style={{ backgroundColor: "rgba(28,171,226,0.1)" }}><Icon className="w-5 h-5 text-[#1cabe2]" aria-hidden /></div>
        <div><h2 className="text-base font-bold text-[#1a2942]">{title}</h2><p className="text-xs text-[#888] mt-0.5">{sub}</p></div>
      </div>
      {right}
    </div>
  );
}

function Modal({ title, onClose, onSave, children, saveLabel = "Save" }: { title: string; onClose: () => void; onSave: () => void; children: ReactNode; saveLabel?: string }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.45)" }} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-xl shadow-2xl w-[560px] max-w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(0,0,0,0.08)]"><h2 className="text-base font-bold text-[#1a2942]">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-[#f0f4f8] text-[#888]"><X className="w-4 h-4" /></button></div>
        <div className="px-6 py-5 overflow-y-auto no-scrollbar flex flex-col gap-4">{children}</div>
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-[rgba(0,0,0,0.08)] bg-[#fafbfc]"><Btn variant="secondary" onClick={onClose}>Cancel</Btn><Btn onClick={onSave}>{saveLabel}</Btn></div>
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

/* ───────── Basic Information / Contact (view + edit) ───────── */
type FieldDef<T> = { key: keyof T & string; label: string; type?: string; required?: boolean; options?: string[]; full?: boolean };
function FormSection<T extends Record<string, string>>({ Icon, title, sub, what, value, fields, apply }: { Icon: typeof User; title: string; sub: string; what: string; value: T; fields: FieldDef<T>[]; apply: (p: Profile, v: T) => void }) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(value);
  const [tried, setTried] = useState(false);
  const missing = (f: FieldDef<T>) => tried && f.required && !draft[f.key].trim();
  const save = () => {
    setTried(true);
    if (fields.some(f => f.required && !draft[f.key].trim())) return fail("Complete the highlighted fields.");
    commitP(p => apply(p, draft)); setEdit(false); setTried(false); submitted(what);
  };
  return (
    <Card className="overflow-hidden">
      <Head Icon={Icon} title={title} sub={sub} right={!edit && <Btn size="sm" variant="secondary" onClick={() => { setDraft(value); setEdit(true); }}><Pencil className="w-3 h-3" aria-hidden />Edit</Btn>} />
      {edit ? (
        <div className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {fields.map(f => <div key={f.key} className={f.full ? "sm:col-span-2" : ""}>
              {f.options
                ? <SelectField id={"pf-" + f.key} label={f.label} value={draft[f.key]} onChange={v => setDraft({ ...draft, [f.key]: v })} options={f.options} />
                : <TextField id={"pf-" + f.key} label={f.label} required={f.required} type={f.type} value={draft[f.key]} error={missing(f)} onChange={v => setDraft({ ...draft, [f.key]: v })} />}
            </div>)}
          </div>
          <div className="flex gap-3 mt-6"><Btn onClick={save}>Save changes</Btn><Btn variant="secondary" onClick={() => { setEdit(false); setTried(false); }}>Cancel</Btn></div>
        </div>
      ) : (
        <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {fields.map(f => <div key={f.key} className={f.full ? "sm:col-span-2" : ""}><dt className="text-xs text-[#888]">{f.label}</dt><dd className="text-sm font-medium text-[#1a2942] mt-0.5 break-words">{f.type === "date" && value[f.key] ? fmtDate(value[f.key]) : value[f.key] || "—"}</dd></div>)}
        </dl>
      )}
    </Card>
  );
}

/* ───────── Experience / Education (add, edit, remove) ───────── */
function ListSection<T extends { id: string }>({ Icon, title, sub, addLabel, what, items, empty, render, form, blank, valid, setItems }: {
  Icon: typeof User; title: string; sub: string; addLabel: string; what: string; items: T[]; empty: string; render: (x: T) => ReactNode;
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
    setEditing(null); submitted(`${isNew ? "add" : "update"} ${what}`);
  };
  return (
    <Card className="overflow-hidden">
      <Head Icon={Icon} title={title} sub={sub} right={<Btn size="sm" onClick={() => open(blank(), true)}><Plus className="w-3 h-3" aria-hidden />{addLabel}</Btn>} />
      {items.length === 0 ? <Empty title={empty} /> : (
        <ul>{items.map(x => (
          <li key={x.id} className="flex items-start gap-4 px-5 py-4 border-t first:border-0 border-[rgba(0,0,0,0.07)]">
            <div className="flex-1 min-w-0">{render(x)}</div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {confirm === x.id ? (
                <><span className="text-xs text-[#555] mr-1">Remove?</span>
                  <Btn size="sm" variant="secondary" onClick={() => { commitP(p => setItems(p, items.filter(i => i.id !== x.id))); setConfirm(null); submitted(`remove ${what}`); }}>Yes</Btn>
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
    commitP(p => { p.skills.push({ id: uid(), name: n, level }); }); setName(""); submitted("add a professional skill");
  };
  const tone: Record<string, string> = { Expert: "bg-[#dff3e8] text-[#00693a]", Intermediate: "bg-[#e3f4fb] text-[#0b6d96]", Beginner: "bg-[#eef1f5] text-[#5c7490]" };
  return (
    <Card className="overflow-hidden">
      <Head Icon={Sparkles} title="Professional Skills" sub="Skills help Hiring Managers see where you fit." />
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
              <button aria-label={`Remove ${s.name}`} onClick={() => { commitP(p => { p.skills = p.skills.filter(x => x.id !== s.id); }); submitted("remove a professional skill"); }} className="p-1 rounded-full text-[#888] hover:bg-[#f0f4f8]"><X className="w-3 h-3" /></button>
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
    if (!/\.(pdf|docx?|xlsx?|zip|png|jpe?g)$/i.test(f.name)) return fail("Unsupported file type. Use PDF, Word, Excel, ZIP or an image.");
    commitP(p => { p.docs.unshift({ id: uid(), name: f.name, kind, size: f.size, at: new Date().toISOString(), status: "Pending" }); }); submitted("add a supporting document");
  };
  return (
    <Card className="overflow-hidden">
      <Head Icon={FileText} title="Supporting Documents" sub="Documents here can be reused in your applications with “Use from profile”." />
      <div className="p-5 border-b border-[rgba(0,0,0,0.07)] flex items-end gap-3 flex-wrap">
        <div className="w-56"><SelectField id="doc-kind" label="Document type" value={kind} onChange={setKind} options={DOC_KINDS} /></div>
        <input ref={input} type="file" className="sr-only" id="doc-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.png,.jpg,.jpeg" onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <Btn onClick={() => input.current?.click()}><Upload className="w-3 h-3" aria-hidden />Upload document</Btn>
        <p className="text-xs text-[#888] pb-2.5">PDF, Word, Excel, ZIP or image, up to 10 MB.</p>
      </div>
      {docs.length === 0 ? <Empty title="No documents uploaded yet" /> : (
        <ul>{docs.map(d => (
          <li key={d.id} className="flex items-center gap-4 px-5 py-3.5 border-t first:border-0 border-[rgba(0,0,0,0.07)]">
            <FileText className="w-5 h-5 text-[#1cabe2] flex-shrink-0" aria-hidden />
            <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-[#1a2942] break-all">{d.name}</p><p className="text-xs text-[#888]">{d.kind} · {fmtSize(d.size)} · uploaded {fmtDate(d.at)}</p></div>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${d.status === "Verified" ? "bg-[#dff3e8] text-[#00693a]" : "bg-[#fff4cf] text-[#8a5a00]"}`}>{d.status}</span>
            <Btn size="sm" variant="ghost" aria-label={`Remove ${d.name}`} onClick={() => { commitP(p => { p.docs = p.docs.filter(x => x.id !== d.id); }); submitted("remove a supporting document"); }}><Trash2 className="w-3 h-3" aria-hidden />Remove</Btn>
          </li>))}</ul>
      )}
    </Card>
  );
}

/* ───────── Router ───────── */
export default function ProfileSection({ name }: { name: string }) {
  const p = useProfile();
  if (name === "Basic Information") return (
    <FormSection<Info> key={name} Icon={User} title="Basic Information" sub="Your personal details as they appear on contracts." what="update your basic information" value={p.info}
      apply={(pr, v) => { pr.info = v; }}
      fields={[{ key: "title", label: "Title", options: ["Mr", "Ms", "Mrs", "Dr", "Prof"] }, { key: "gender", label: "Gender", options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
        { key: "firstName", label: "First name", required: true }, { key: "lastName", label: "Last name", required: true }, { key: "dob", label: "Date of birth", type: "date", required: true },
        { key: "nationality", label: "Nationality", required: true }, { key: "residence", label: "Country of residence", required: true }, { key: "language", label: "Preferred language" }, { key: "taxId", label: "Tax ID", required: true }]} />
  );
  if (name === "Contact") return (
    <FormSection<ContactInfo> key={name} Icon={Phone} title="Contact" sub="How UNICEF reaches you about your applications and contracts." what="update your contact details" value={p.contact}
      apply={(pr, v) => { pr.contact = v; }}
      fields={[{ key: "email", label: "Email", type: "email", required: true, full: true }, { key: "phone", label: "Phone", required: true }, { key: "altPhone", label: "Alternate phone" },
        { key: "address", label: "Address", required: true, full: true }, { key: "city", label: "City", required: true }, { key: "postal", label: "Postal code" }, { key: "country", label: "Country", required: true }]} />
  );
  if (name === "Experience") return (
    <ListSection<Exp> Icon={Briefcase} title="Experience" sub="Roles that show your background in procurement and delivery." addLabel="Add experience" what="work experience" items={[...p.exp].sort((x, y) => y.from.localeCompare(x.from))} empty="No experience added yet"
      blank={() => ({ id: uid(), role: "", org: "", from: "", to: "", desc: "" })} valid={d => !!(d.role.trim() && d.org.trim() && d.from)} setItems={(pr, l) => { pr.exp = l; }}
      render={x => (<><p className="text-sm font-bold text-[#1a2942]">{x.role}</p><p className="text-xs text-[#555]">{x.org} · {monthLabel(x.from)} – {x.to ? monthLabel(x.to) : "Present"}</p>{x.desc && <p className="text-xs text-[#777] mt-1.5 max-w-[70ch]">{x.desc}</p>}</>)}
      form={(d, set, t) => (<>
        <TextField id="ex-role" label="Role" required value={d.role} error={t && !d.role.trim()} onChange={v => set({ role: v })} />
        <TextField id="ex-org" label="Organisation" required value={d.org} error={t && !d.org.trim()} onChange={v => set({ org: v })} />
        <div className="grid grid-cols-2 gap-4"><TextField id="ex-from" label="From" type="month" required value={d.from} error={t && !d.from} onChange={v => set({ from: v })} /><TextField id="ex-to" label="To (leave empty if current)" type="month" value={d.to} onChange={v => set({ to: v })} /></div>
        <Field label="Description" htmlFor="ex-desc"><textarea id="ex-desc" rows={3} className={inputCls() + " resize-y"} value={d.desc} onChange={e => set({ desc: e.target.value })} /></Field></>)} />
  );
  if (name === "Education") return (
    <ListSection<Edu> Icon={GraduationCap} title="Education" sub="Degrees and qualifications." addLabel="Add education" what="education" items={[...p.edu].sort((x, y) => y.year.localeCompare(x.year))} empty="No education added yet"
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
