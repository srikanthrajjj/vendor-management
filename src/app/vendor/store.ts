import { useSyncExternalStore } from "react";
import { mailLines, seedInvoices, seedMails, seedUpdates } from "./seedData";

/* ───────── Types ───────── */
export type Status =
  | "Available" | "Draft" | "Applied" | "Under Review"
  | "Need Clarification" | "Awarded" | "Not Awarded" | "Closed";
export type RespStatus = Exclude<Status, "Available" | "Closed">;

export type DocDef = { label: string; mandatory: boolean; hint: string; profileFile?: string };
export type Opp = {
  id: string; no: string; title: string; loc: string;
  cur: string; budget: string; type: string; duration: string; summary: string;
  docs: string[]; deadline: Date; published: Date;
};
export type Comment = { id: string; by: "vendor" | "hm"; text: string; at: string; file?: string };
export type FileMeta = { name: string; size: number; at: string };
export type Resp = {
  status: RespStatus;
  docs: Record<string, FileMeta>; submittedAt: string | null; ref: string | null; replyBy: string | null;
  comments: Comment[]; history: { at: string; text: string }[];
};
export type Note = { id: string; at: string; text: string; opp: string; tab: "response" | "clarifications" | "tender"; read: boolean };
export type Contract = { po: string; start: string; end: string };
/* Invoices: a case moves from the vendor to UNICEF and back until it is paid or rejected. */
export type InvStatus = "Action needed" | "Submitted" | "Under review" | "Approved" | "Paid" | "Rejected";
export type InvBucket = "mine" | "unicef" | "closed";
export type Invoice = {
  id: string; invoiceNo: string; po: string; amount: number; currency: string; invoiceDate: string; submittedAt: string; status: InvStatus;
  bank: string; description: string; file: string; info: string;
  messages: { by: "unicef" | "vendor"; text: string; at: string }[]; history: { at: string; text: string }[];
};
/* Data updates: every profile or bank change request becomes a case. */
export type DUStatus = "Open" | "Completed" | "Rejected" | "Suspended";
export type DataUpdate = {
  id: string; title: string; area: string; submittedAt: string; status: DUStatus;
  changes: { label: string; from: string; to: string }[]; proof?: string; reason?: string; note?: string; history: { at: string; text: string }[];
};
/* Email-style notifications produced by invoices and data updates. */
export type Mail = { id: string; kind: "invoices" | "cases"; subject: string; at: string; caseNo: string; read: boolean; lines: string[]; link?: { section: string; id: string; tab: string } };
export type State = { v: 4; resp: Record<string, Resp>; notes: Note[]; contracts: Contract[]; pre: Record<string, Comment[]>; invoices: Invoice[]; updates: DataUpdate[]; mails: Mail[] };

/* ───────── Reference data ───────── */
export const DOCS: Record<string, DocDef> = {
  tech: { label: "Technical Proposal", mandatory: true, hint: "Methodology, work plan, team and delivery approach. PDF." },
  fin: { label: "Financial Proposal", mandatory: true, hint: "Itemised price schedule in the offered currency. PDF or XLSX." },
  reg: { label: "Company Registration Certificate", mandatory: true, hint: "Valid certificate of incorporation or equivalent.", profileFile: "Company-Registration-Certificate.pdf" },
  tax: { label: "Tax Compliance Certificate", mandatory: true, hint: "Issued within the last 12 months.", profileFile: "Tax-Compliance-Certificate.pdf" },
  coc: { label: "Signed Vendor Code of Conduct", mandatory: true, hint: "Signed and dated by an authorised signatory." },
  ref: { label: "Past Performance References", mandatory: false, hint: "Up to three comparable contracts from the last five years." },
  cert: { label: "Quality / Product Certifications", mandatory: false, hint: "ISO, CE, WHO prequalification or equivalent." },
};
export const CRITERIA: [string, number][] = [
  ["Technical compliance", 40], ["Price competitiveness", 30], ["Relevant experience", 20], ["Delivery timeline", 10],
];
export const VENDOR = { name: "Shirin Haghi", company: "Smile Ventures Pvt Ltd", id: "V-100482" };

const DAY = 864e5;
export function addDays(n: number) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; }

const RAW = [
  { id: "adv0001115", no: "ADV0001115", title: "Procurement and Deployment of Enterprise Document Management System (EDMS)", loc: "USA", pub: -9, due: 14, cur: "INR", budget: "1,20,00,000", type: "Open Tender", duration: "12 Months (Implementation) + 3 Years Annual Maintenance & Support (AMC)",
    summary: "This procurement seeks proposals from qualified technology vendors for the supply, implementation, configuration, and ongoing support of an Enterprise Document Management System (EDMS). The solution will provide secure document storage, version control, workflow automation, electronic approvals, advanced search capabilities, and seamless integration with existing enterprise applications. The objective is to improve operational efficiency, ensure regulatory compliance, strengthen information security, and enable centralized management of digital documents across the organization.",
    docs: ["tech", "fin", "reg", "tax", "coc", "ref"] },
  { id: "adv0001121", no: "ADV0001121", title: "Procurement of Mobile Legal Support Units", loc: "USA", pub: -20, due: 5, cur: "USD", budget: "2,600,000", type: "Open Tender", duration: "9 Months delivery + 2 Years warranty",
    summary: "Supply of fully fitted mobile units that bring legal aid and child-protection case support to remote communities, including vehicle, onboard communications equipment, and operator training.",
    docs: ["tech", "fin", "reg", "tax", "coc", "cert"] },
  { id: "adv0001123", no: "ADV0001123", title: "Supply of Water Purification and Sanitation Equipment", loc: "AFG", pub: -14, due: 35, cur: "USD", budget: "1,850,000", type: "Restricted Tender", duration: "6 Months delivery + installation",
    summary: "Supply, delivery and commissioning of water purification units, hand-washing stations and sanitation kits for schools and health facilities, with spare parts and user training.",
    docs: ["tech", "fin", "reg", "tax", "coc", "cert"] },
  { id: "adv0001119", no: "ADV0001119", title: "Procurement of ICT Equipment for Digital Learning Centers", loc: "USA", pub: -6, due: 60, cur: "USD", budget: "940,000", type: "Open Tender", duration: "4 Months delivery + 3 Years warranty",
    summary: "Laptops, tablets, networking gear and charging carts for digital learning centers, including configuration, asset tagging and a three-year onsite warranty.",
    docs: ["tech", "fin", "reg", "tax", "coc", "ref"] },
  { id: "adv0001122", no: "ADV0001122", title: "Supply and Delivery of Medical Equipment for Primary Health Centres", loc: "South Africa", pub: -11, due: 21, cur: "USD", budget: "3,200,000", type: "Open Tender", duration: "8 Months delivery + 12 Months service",
    summary: "Supply and delivery of diagnostic and maternal-health equipment for primary health centres, including installation, calibration and biomedical technician training.",
    docs: ["tech", "fin", "reg", "tax", "coc", "cert"] },
];
export const OPPS: Opp[] = RAW.map(({ pub, due, ...o }) => ({ ...o, published: addDays(pub), deadline: addDays(due) }));
export const oppById = (id: string | null | undefined) => OPPS.find(o => o.id === id);

/* ───────── Seed ───────── */
const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();
const ahead = (d: number) => new Date(Date.now() + d * DAY).toISOString();
function seedContracts(): Contract[] {
  const c = (po: string, from: number, to: number): Contract => ({ po, start: addDays(from).toISOString(), end: addDays(to).toISOString() });
  const list = [
    c("0043470738", -62, 24), c("0043468641", -90, 75), c("0043463236", -165, 140), c("0043461864", -183, 210),
    c("0043390112", -640, -170), c("0043377521", -520, -210), c("0043351098", -700, -335),
  ];
  // Extra deterministic sample rows so the lists run past one page (26 more active, 22 more expired).
  for (let i = 0; i < 26; i++) list.push(c(`00434${String(10000 + i * 3719).slice(-5)}`, -(60 + ((i * 37) % 300)), 8 + ((i * 29) % 330)));
  for (let i = 0; i < 22; i++) { const end = -(12 + ((i * 41) % 600)); list.push(c(`00432${String(20000 + i * 4231).slice(-5)}`, end - (120 + ((i * 53) % 400)), end)); }
  return list;
}
function seedExtras() {
  const invoices = seedInvoices(), updates = seedUpdates();
  return { invoices, updates, mails: seedMails(VENDOR.name, invoices, updates) };
}
function seed(sample = false): State {
  const f = (name: string, size: number, d: number): FileMeta => ({ name, size, at: ago(d) });
  if (!sample) return { v: 4, contracts: seedContracts(), pre: {}, resp: {}, notes: [], ...seedExtras() };
  return {
    v: 4, contracts: seedContracts(), pre: {}, ...seedExtras(),
    resp: {
      adv0001121: {
        status: "Under Review",
        docs: { tech: f("Technical-Proposal-MLSU.pdf", 2400000, 6), fin: f("Financial-Proposal-MLSU.xlsx", 310000, 6), reg: f("Company-Registration-Certificate.pdf", 480000, 6), tax: f("Tax-Compliance-Certificate.pdf", 520000, 6), coc: f("Code-of-Conduct-signed.pdf", 210000, 6) },
        submittedAt: ago(6), ref: "RSP482913", replyBy: null, comments: [],
        history: [{ at: ago(7), text: "Response started" }, { at: ago(6), text: "Response submitted (RSP482913)" }, { at: ago(4), text: "Status changed to Under Review" }],
      },
      adv0001123: {
        status: "Need Clarification",
        docs: { tech: f("WASH-Technical-Proposal.pdf", 3100000, 9), fin: f("WASH-Price-Schedule.pdf", 260000, 9), reg: f("Company-Registration-Certificate.pdf", 480000, 9), tax: f("Tax-Compliance-Certificate.pdf", 520000, 9), coc: f("Code-of-Conduct-signed.pdf", 210000, 9) },
        submittedAt: ago(9), ref: "RSP307744", replyBy: ahead(5),
        comments: [{ id: "c1", by: "hm", at: ago(1), text: "Please upload your NSF/WHO certification for the filtration units and confirm the installation timeline for remote districts." }],
        history: [{ at: ago(10), text: "Response started" }, { at: ago(9), text: "Response submitted (RSP307744)" }, { at: ago(5), text: "Status changed to Under Review" }, { at: ago(1), text: "Hiring Manager requested clarification" }],
      },
    },
    notes: [{ id: "n1", at: ago(1), text: "Clarification requested on ADV0001123", opp: "adv0001123", tab: "clarifications", read: false }],
  };
}

/* ───────── Store ───────── */
const KEY = "vendor-portal-v7";
function load(): State {
  try { const r = localStorage.getItem(KEY); if (r) { const p = JSON.parse(r); if (p?.v === 4) return p; } } catch { /* ignore */ }
  return seed();
}
let state: State = load();
const subs = new Set<() => void>();
function commit(fn: (s: State) => void) {
  const next = structuredClone(state); fn(next); state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  subs.forEach(f => f());
}
export function useVendor(): State {
  return useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => state);
}

/* ───────── Selectors / helpers ───────── */
export const isClosed = (o: Opp) => o.deadline.getTime() < addDays(0).getTime();
export const statusOf = (o: Opp, s: State): Status => s.resp[o.id]?.status ?? (isClosed(o) ? "Closed" : "Available");
export const canEdit = (r?: Resp) => !!r && (r.status === "Draft" || r.status === "Need Clarification");
export const daysLeft = (o: Opp) => Math.round((o.deadline.getTime() - addDays(0).getTime()) / DAY);
export const closingSoon = (o: Opp) => !isClosed(o) && daysLeft(o) <= 7;
export function countdown(o: Opp) {
  const d = daysLeft(o);
  return d < 0 ? "Closed" : d === 0 ? "Due today" : d === 1 ? "1 day left" : `${d} days left`;
}
export const fmtDate = (d: Date | string) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
export const fmtDateTime = (d: string) => new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const fmtSize = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
export const money = (n: string | number) => Number(n).toLocaleString("en-US");
export const unreadCount = (s: State) => s.notes.filter(n => !n.read).length;

export type Check = { key: string; label: string; ok: boolean };
export function checklist(o: Opp, r: Resp): Check[] {
  return o.docs.filter(d => DOCS[d].mandatory).map(d => ({ key: d, label: `${DOCS[d].label} attached`, ok: !!r.docs[d] }));
}

/* Contracts */
export const isActiveContract = (c: Contract) => new Date(c.end).getTime() >= addDays(0).getTime();
export const fmtIso = (d: string) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };

export type ActionItem = { kind: "clarify" | "draft" | "closing" | "invoice"; oppId: string; title: string; detail: string; cta: string; tab: "response" | "clarifications" | "tender"; nav?: [string, string | null, string] };
export function actionItems(s: State): ActionItem[] {
  const out: ActionItem[] = [];
  OPPS.forEach(o => { const r = s.resp[o.id];
    if (r?.status === "Need Clarification") out.push({ kind: "clarify", oppId: o.id, title: `Reply to clarification on ${o.no}`, detail: r.replyBy ? `Reply by ${fmtDate(r.replyBy)}` : "Hiring Manager is waiting", cta: "Reply", tab: "clarifications" }); });
  OPPS.forEach(o => { const r = s.resp[o.id];
    if (r?.status === "Draft") out.push({ kind: "draft", oppId: o.id, title: `Finish your draft for ${o.no}`, detail: `Deadline ${fmtDate(o.deadline)} · ${countdown(o)}`, cta: "Continue", tab: "response" }); });
  s.invoices.filter(i => i.status === "Action needed").forEach(i =>
    out.push({ kind: "invoice", oppId: "", title: `Reply to UNICEF on invoice ${i.id}`, detail: `${i.invoiceNo} · ${i.currency} ${i.amount.toLocaleString("en-US")}`, cta: "Reply", tab: "response", nav: ["invoices", i.id, "mine"] }));
  OPPS.filter(o => !s.resp[o.id] && closingSoon(o)).forEach(o =>
    out.push({ kind: "closing", oppId: o.id, title: `${o.no} closes ${daysLeft(o) === 0 ? "today" : "in " + daysLeft(o) + " days"}`, detail: o.title, cta: "Start response", tab: "tender" }));
  return out;
}

/* ───────── Actions ───────── */
const hist = (r: Resp, text: string) => r.history.push({ at: new Date().toISOString(), text });
const note = (s: State, opp: string, text: string, tab: Note["tab"]) =>
  s.notes.unshift({ id: Math.random().toString(36).slice(2), at: new Date().toISOString(), text, opp, tab, read: false });

export function startResponse(id: string) {
  commit(s => {
    if (s.resp[id]) return;
    const pre = s.pre[id] || [];
    s.resp[id] = { status: "Draft", docs: {}, submittedAt: null, ref: null, replyBy: null, comments: pre, history: [] };
    delete s.pre[id];
    hist(s.resp[id], "Response started");
  });
}
export function saveDraft(id: string) { commit(s => { if (s.resp[id]) hist(s.resp[id], "Draft saved"); }); }
export function setDoc(id: string, d: string, meta: { name: string; size: number }) {
  commit(s => { const r = s.resp[id]; if (!canEdit(r)) return; const had = !!r.docs[d];
    r.docs[d] = { ...meta, at: new Date().toISOString() }; hist(r, `${had ? "Replaced" : "Uploaded"} ${DOCS[d].label} (${meta.name})`); });
}
export function removeDoc(id: string, d: string) {
  commit(s => { const r = s.resp[id]; if (!canEdit(r)) return; delete r.docs[d]; hist(r, `Removed ${DOCS[d].label}`); });
}
export function submitResponse(id: string): string {
  let ref = "";
  commit(s => {
    const r = s.resp[id], o = oppById(id)!; if (!canEdit(r)) return;
    const re = r.status === "Need Clarification";
    ref = r.ref || "RSP" + Math.floor(100000 + Math.random() * 900000);
    r.ref = ref; r.status = "Applied"; r.submittedAt = new Date().toISOString(); r.replyBy = null;
    hist(r, `${re ? "Response resubmitted after clarification" : "Response submitted"} (${ref})`);
    note(s, id, `${re ? "Response resubmitted for" : "Response submitted for"} ${o.no} (${ref})`, "response");
  });
  return ref;
}
export function addComment(id: string, text: string, file?: string) {
  commit(s => {
    const c: Comment = { id: Math.random().toString(36).slice(2), by: "vendor", text, at: new Date().toISOString(), file };
    if (s.resp[id]) { s.resp[id].comments.push(c); hist(s.resp[id], "Vendor commented"); }
    else (s.pre[id] = s.pre[id] || []).push(c);
  });
}
export function markAllRead() { commit(s => s.notes.forEach(n => (n.read = true))); }

/* ───────── Invoices, data updates, notifications ───────── */
export const bucketOf = (st: InvStatus): InvBucket => (st === "Action needed" ? "mine" : st === "Paid" || st === "Rejected" ? "closed" : "unicef");
export const invCounts = (s: State) => ({ mine: s.invoices.filter(i => bucketOf(i.status) === "mine").length, unicef: s.invoices.filter(i => bucketOf(i.status) === "unicef").length, closed: s.invoices.filter(i => bucketOf(i.status) === "closed").length });
export const duCounts = (s: State) => ({ open: s.updates.filter(u => u.status === "Open").length, completed: s.updates.filter(u => u.status === "Completed").length, rejected: s.updates.filter(u => u.status === "Rejected").length, suspended: s.updates.filter(u => u.status === "Suspended").length });
export const unreadByKind = (s: State) => ({ opps: s.notes.filter(n => !n.read).length, invoices: s.mails.filter(m => m.kind === "invoices" && !m.read).length, cases: s.mails.filter(m => m.kind === "cases" && !m.read).length });
export const allUnread = (s: State) => { const u = unreadByKind(s); return u.opps + u.invoices + u.cases; };

const caseId = (prefix: string, base: number, taken: string[]) => { let n = base + Math.floor(Math.random() * 900); let id = prefix + String(n).padStart(7, "0"); while (taken.includes(id)) { n++; id = prefix + String(n).padStart(7, "0"); } return id; };
const rid = () => Math.random().toString(36).slice(2, 10);

export function submitInvoice(d: { invoiceNo: string; po: string; amount: number; currency: string; invoiceDate: string; bank: string; description: string; file: string; info: string }): string {
  let id = "";
  commit(s => {
    id = caseId("CIC", 62600, s.invoices.map(i => i.id));
    const at = new Date().toISOString();
    s.invoices.unshift({ id, ...d, invoiceDate: new Date(d.invoiceDate).toISOString(), submittedAt: at, status: "Submitted", messages: [], history: [{ at, text: "Invoice submitted" }] });
    s.mails.unshift({ id: rid(), kind: "invoices", subject: `Invoice case ${id} received by UNICEF for ${VENDOR.name}`, at, caseNo: id, read: false, lines: mailLines.invoiceReceived(VENDOR.name, id), link: { section: "invoices", id, tab: "unicef" } });
  });
  return id;
}
export function replyInvoice(id: string, text: string) {
  commit(s => {
    const i = s.invoices.find(x => x.id === id); if (!i) return;
    const at = new Date().toISOString();
    i.messages.push({ by: "vendor", text, at });
    if (i.status === "Action needed") { i.status = "Under review"; i.history.push({ at, text: "You replied. Back with UNICEF for review" }); }
    else i.history.push({ at, text: "You sent a message" });
  });
}
export function addDataUpdate(d: { title: string; area: string; changes: DataUpdate["changes"]; proof?: string; reason?: string }): string {
  let id = "";
  commit(s => {
    id = caseId("VENC", 1600, s.updates.map(u => u.id));
    const at = new Date().toISOString();
    s.updates.unshift({ id, ...d, submittedAt: at, status: "Open", history: [{ at, text: "Request submitted" }, { at, text: "Sent to UNICEF for verification" }] });
    s.mails.unshift({ id: rid(), kind: "cases", subject: `${d.title} case ${id} received`, at, caseNo: id, read: false, lines: mailLines.dataReceived(VENDOR.name, id, d.title), link: { section: "dataupdates", id, tab: "open" } });
  });
  return id;
}
export function markMailRead(id: string) { commit(s => { const m = s.mails.find(x => x.id === id); if (m) m.read = true; }); }
export function markMailsRead(kind: "invoices" | "cases") { commit(s => s.mails.forEach(m => { if (m.kind === kind) m.read = true; })); }
