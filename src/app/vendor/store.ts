import { useSyncExternalStore } from "react";
import { mailLines, seedInvoices, seedMails, seedUpdates } from "./seedData";
import { seedBids, seedEvals } from "./hmData";

/* ───────── Types ───────── */
export type Status =
  | "Available" | "Draft" | "Applied" | "Under Review"
  | "Need Clarification" | "Awarded" | "Not Awarded" | "Closed";
export type RespStatus = Exclude<Status, "Available" | "Closed">;

export type DocDef = { label: string; mandatory: boolean; hint: string; profileFile?: string; validity?: boolean; template?: string };
export type Opp = {
  id: string; no: string; title: string; loc: string;
  cur: string; budget: string; type: string; duration: string; summary: string;
  docs: string[]; deadline: Date; published: Date;
  /** Optional terms of reference, shown to vendors on the advertisement */
  contractType?: string; arrangement?: string; background?: string; purpose?: string; requirements?: string; torFile?: string; remarks?: string;
  crit: [string, number][]; state: "Draft" | "Published" | "Awarded"; awardedTo?: string;
};
export type Comment = { id: string; by: "vendor" | "hm"; text: string; at: string; file?: string };
export type FileMeta = { name: string; size: number; at: string; validFrom?: string; validTo?: string; fromProfile?: boolean };
export type Resp = {
  status: RespStatus;
  docs: Record<string, FileMeta>; submittedAt: string | null; ref: string | null; replyBy: string | null;
  comments: Comment[]; history: { at: string; text: string }[];
  /** document key → reason the Hiring Manager asked for it to be resubmitted */
  flags?: Record<string, string>;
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
/* Hiring Manager side */
export type Vendor = { key: string; name: string; country: string; contact: string; email: string };
export type BidStatus = "Applied" | "Under Review" | "Need Clarification" | "Awarded" | "Not Awarded";
export type Bid = { adId: string; vendor: Vendor; submittedAt: string; docs: Record<string, FileMeta>; status: BidStatus; replyBy: string | null; comments: Comment[]; flags?: Record<string, string> };
export type Eval = { scores: (number | null)[]; notes: string; at: string };
export type AdRecord = Omit<Opp, "deadline" | "published"> & { deadline: string; published: string };
export type AdMeta = { state: Opp["state"]; awardedTo?: string; awardedAt?: string; justification?: string; po?: string };
export const ME: Vendor = { key: "me", name: "Smile Ventures Pvt Ltd", country: "India", contact: "Shirin Haghi", email: "shirin.haghi@smileventures.example" };
export type State = {
  v: 5; resp: Record<string, Resp>; notes: Note[]; contracts: Contract[]; pre: Record<string, Comment[]>; invoices: Invoice[]; updates: DataUpdate[]; mails: Mail[];
  ads: AdRecord[]; adMeta: Record<string, AdMeta>; bids: Bid[]; evals: Record<string, Eval>;
};

/* ───────── Reference data ───────── */
export const DOCS: Record<string, DocDef> = {
  tech: { label: "Technical Proposal", mandatory: true, hint: "Methodology, work plan, team and delivery approach. PDF." },
  fin: { label: "Financial Proposal", mandatory: true, hint: "Itemised price schedule in the offered currency. PDF or XLSX.", template: "Price-Schedule-Template" },
  reg: { label: "Company Registration Certificate", mandatory: true, hint: "Valid certificate of incorporation or equivalent.", profileFile: "Company-Registration-Certificate.pdf", validity: true },
  tax: { label: "Tax Compliance Certificate", mandatory: true, hint: "Issued within the last 12 months.", profileFile: "Tax-Compliance-Certificate.pdf", validity: true },
  coc: { label: "Signed Vendor Code of Conduct", mandatory: true, hint: "Signed and dated by an authorised signatory.", template: "Vendor-Code-of-Conduct-Template" },
  ref: { label: "Past Performance References", mandatory: false, hint: "Up to three comparable contracts from the last five years.", template: "Past-Performance-References-Template" },
  cv: { label: "Up-to-date CV", mandatory: true, hint: "Your current curriculum vitae. PDF or Word." },
  cover: { label: "Cover letter", mandatory: true, hint: "Why you are the right fit for this assignment. One page." },
  cert: { label: "Quality / Product Certifications", mandatory: false, hint: "ISO, CE, WHO prequalification or equivalent.", validity: true },
};
export const CRITERIA: [string, number][] = [
  ["Technical compliance", 40], ["Price competitiveness", 30], ["Relevant experience", 20], ["Delivery timeline", 10],
];
export const VENDOR = { name: "Shirin Haghi", company: "Smile Ventures Pvt Ltd", id: "V-100482" };

const DAY = 864e5;
export function addDays(n: number) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; }

const RAW = [
  { id: "adv0001130", no: "ADV0001130", title: "National Consultant: Mapping and Assessment of the Alternative Care System and Development of a National Childcare Reform Strategy, Nepal", loc: "Nepal", pub: -3, due: 5, cur: "USD", budget: "Negotiable", type: "Individual Consultancy", duration: "9.3 months", contractType: "Consultant", arrangement: "Home based with travel",
    summary: "UNICEF is looking for a National Consultant to map and assess the alternative care system in Nepal and to lead development of the draft National Childcare Reform Strategy and implementation roadmap.",
    background: "Nepal has established an important legal and policy foundation for the protection of children without adequate parental care, guided by the UN Convention on the Rights of the Child (CRC), the UN Guidelines for the Alternative Care of Children (2009) and the Constitution of Nepal (2015), which recognizes every child's right to proper care, upbringing, protection and development from both the family and the State. The Act Relating to Children, 2018 and the Rules Relating to Children, 2022 provide for a hierarchy of alternative care options, establish responsibilities for placement and monitoring, and regulate childcare homes.\n\nThe federal system has also redistributed child protection responsibilities across federal, provincial and local levels, with local governments and designated child protection structures expected to play a central role in identifying vulnerable children, supporting families, determining placements and monitoring care.", purpose: "The purpose of this assignment is to map and assess the alternative care landscape in Nepal and use the evidence generated to inform a comprehensive and actionable National Childcare Reform Strategy and phased implementation roadmap.\n\nThe assignment will be undertaken in two linked phases by an International Consultant and a National Consultant. In Phase 1, the International Consultant will lead the national mapping and functional assessment of the alternative care system, with support from the National Consultant. In Phase 2, the National Consultant will lead the development of the draft National Childcare Reform Strategy and implementation roadmap, based on the validated findings and recommendations, with technical support from the International Consultant. This ToR covers the National Consultant.", requirements: "UNICEF's core values of Care, Respect, Integrity, Trust and Accountability and Sustainability (CRITAS) underpin everything we do\nSelected candidates undergo reference and background checks, including verification of academic credentials and employment history\nCandidates with disabilities may be asked to submit supporting documentation in relation to their disability, in confidence", torFile: "TOR-TMC0008426.pdf", remarks: "UNICEF does not charge a processing fee at any stage of its recruitment, selection and hiring processes. UNICEF does not ask for applicants' bank account information.\n\nOnly shortlisted candidates will be contacted and advance to the next stage of the selection process.",
    docs: ["cv", "cover", "fin", "tech"] },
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
const BASE_ADS: Opp[] = RAW.map(({ pub, due, ...o }) => ({ ...o, published: addDays(pub), deadline: addDays(due), crit: CRITERIA, state: "Published" as const }));
/** ADS holds every advertisement (the Hiring Manager sees drafts); OPPS is what vendors can see. Both are rebuilt in place on every state change. */
export const ADS: Opp[] = [];
export const OPPS: Opp[] = [];
export const oppById = (id: string | null | undefined) => ADS.find(o => o.id === id);
function syncAds(s: State) {
  const base = BASE_ADS.map(o => ({ ...o, ...(s.adMeta[o.id] ? { state: s.adMeta[o.id].state, awardedTo: s.adMeta[o.id].awardedTo } : {}) }));
  const mine: Opp[] = s.ads.map(a => ({ ...a, deadline: new Date(a.deadline), published: new Date(a.published) }));
  ADS.length = 0; ADS.push(...base, ...mine);
  OPPS.length = 0; OPPS.push(...ADS.filter(o => o.state !== "Draft"));
}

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
  const bids = seedBids(BASE_ADS, d => DOCS[d].label);
  return { invoices, updates, mails: seedMails(VENDOR.name, invoices, updates), ads: [] as AdRecord[], adMeta: {} as Record<string, AdMeta>, bids, evals: seedEvals(bids, CRITERIA.length) };
}
function seed(sample = false): State {
  const f = (name: string, size: number, d: number): FileMeta => ({ name, size, at: ago(d) });
  if (!sample) return { v: 5, contracts: seedContracts(), pre: {}, resp: {}, notes: [], ...seedExtras() };
  return {
    v: 5, contracts: seedContracts(), pre: {}, ...seedExtras(),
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
const KEY = "vendor-portal-v8";
function load(): State {
  try { const r = localStorage.getItem(KEY); if (r) { const p = JSON.parse(r); if (p?.v === 5) return p; } } catch { /* ignore */ }
  return seed();
}
let state: State = load();
syncAds(state);
const subs = new Set<() => void>();
function commit(fn: (s: State) => void) {
  const next = structuredClone(state); fn(next); syncAds(next); state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  subs.forEach(f => f());
}
/** Keeps the Vendor portal and the Hiring Manager console (two tabs or windows, same browser) showing the same data live. */
if (typeof window !== "undefined") {
  window.addEventListener("storage", e => {
    if (e.storageArea !== localStorage || (e.key !== null && e.key !== KEY)) return;
    state = load(); syncAds(state); subs.forEach(f => f());
  });
}
export function useVendor(): State {
  return useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => state);
}

/* ───────── Selectors / helpers ───────── */
export const isClosed = (o: Opp) => o.state === "Awarded" || o.deadline.getTime() < addDays(0).getTime();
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
/** Active, due for update (30 days or less left) or expired. Null when the document carries no expiry date. */
export type DocState = "Active" | "Due for update" | "Expired";
export function docState(f?: FileMeta): DocState | null {
  if (!f?.validTo) return null;
  const days = Math.floor((new Date(f.validTo + "T23:59:59").getTime() - Date.now()) / DAY);
  return days < 0 ? "Expired" : days <= 30 ? "Due for update" : "Active";
}
export function checklist(o: Opp, r: Resp): Check[] {
  return o.docs.filter(d => DOCS[d].mandatory || r.flags?.[d]).map(d => ({ key: d, label: r.flags?.[d] ? `${DOCS[d].label} resubmitted` : `${DOCS[d].label} attached`, ok: !!r.docs[d] && !r.flags?.[d] && (!DOCS[d].validity || !DOCS[d].mandatory || (!!r.docs[d].validTo && docState(r.docs[d]) !== "Expired")) && docState(r.docs[d]) !== "Expired" }));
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

/** Mandatory documents already on the vendor's profile are attached automatically. The vendor can replace them but not remove them. */
export const profileDoc = (d: string): FileMeta | null => {
  const def = DOCS[d]; if (!def.profileFile || !def.mandatory) return null;
  return { name: def.profileFile, size: 500000, at: new Date().toISOString(), fromProfile: true, validFrom: fmtIso(addDays(-200).toISOString()), validTo: fmtIso(addDays(d === "tax" ? 165 : 700).toISOString()) };
};
export function attachProfileDocs(id: string) {
  commit(s => {
    const r = s.resp[id], o = oppById(id); if (!r || !o || r.status !== "Draft") return;
    for (const d of o.docs) { const m = profileDoc(d); if (m && !r.docs[d]) { r.docs[d] = m; hist(r, `${DOCS[d].label} attached from your profile`); } }
  });
}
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
export function setDoc(id: string, d: string, meta: { name: string; size: number; validFrom?: string; validTo?: string }) {
  commit(s => { const r = s.resp[id]; if (!canEdit(r)) return; const had = !!r.docs[d]; if (r.flags?.[d]) { delete r.flags[d]; }
    r.docs[d] = { ...meta, at: new Date().toISOString() }; hist(r, `${had ? "Replaced" : "Uploaded"} ${DOCS[d].label} (${meta.name})`); });
}
export function setDocValidity(id: string, d: string, validFrom: string, validTo: string) {
  commit(s => { const r = s.resp[id]; if (!canEdit(r) || !r.docs[d]) return; r.docs[d].validFrom = validFrom || undefined; r.docs[d].validTo = validTo || undefined; });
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
    r.flags = {}; r.ref = ref; r.status = "Applied"; r.submittedAt = new Date().toISOString(); r.replyBy = null;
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
export function addDataUpdate(d: { title: string; area: string; changes: DataUpdate["changes"]; proof?: string; reason?: string; instant?: boolean }): string {
  let id = "";
  commit(s => {
    id = caseId("VENC", 1600, s.updates.map(u => u.id));
    const at = new Date().toISOString();
    const { instant, ...rest } = d;
    s.updates.unshift({ id, ...rest, submittedAt: at, status: instant ? "Completed" : "Open", history: [{ at, text: "Request submitted" }, { at, text: instant ? "Applied immediately" : "Sent to UNICEF for verification" }] });
    s.mails.unshift({ id: rid(), kind: "cases", subject: `${d.title} case ${id} received`, at, caseNo: id, read: false, lines: mailLines.dataReceived(VENDOR.name, id, d.title), link: { section: "dataupdates", id, tab: instant ? "completed" : "open" } });
  });
  return id;
}
export function markMailRead(id: string) { commit(s => { const m = s.mails.find(x => x.id === id); if (m) m.read = true; }); }
export function markMailsRead(kind: "invoices" | "cases") { commit(s => s.mails.forEach(m => { if (m.kind === kind) m.read = true; })); }

/* ───────── Hiring Manager ───────── */
export type BidView = { key: string; vendor: Vendor; submittedAt: string; docs: Record<string, FileMeta>; status: BidStatus; replyBy: string | null; comments: Comment[]; flags?: Record<string, string>; isMe: boolean };
/** Every vendor that has submitted a response to this advertisement, including the signed-in vendor. */
export function bidsFor(s: State, adId: string): BidView[] {
  const out: BidView[] = s.bids.filter(b => b.adId === adId).map(b => ({ key: b.vendor.key, vendor: b.vendor, submittedAt: b.submittedAt, docs: b.docs, status: b.status, replyBy: b.replyBy, comments: b.comments, flags: b.flags, isMe: false }));
  const r = s.resp[adId];
  if (r && r.status !== "Draft" && r.submittedAt) out.push({ key: ME.key, vendor: ME, submittedAt: r.submittedAt, docs: r.docs, status: r.status as BidStatus, replyBy: r.replyBy, comments: r.comments, flags: r.flags, isMe: true });
  return out.sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt));
}
export const evalKey = (adId: string, key: string) => `${adId}|${key}`;
/** Weighted score out of 100, or null until every criterion has a score. */
export function totalScore(crit: [string, number][], ev?: Eval): number | null {
  if (!ev || ev.scores.length < crit.length || ev.scores.some((x, i) => i < crit.length && x == null)) return null;
  return Math.round(crit.reduce((n, [, w], i) => n + (ev.scores[i] as number) * w / 10, 0) * 10) / 10;
}
export type AdPhase = "Draft" | "Open" | "Evaluating" | "Awarded";
export const adPhase = (o: Opp): AdPhase => (o.state === "Draft" ? "Draft" : o.state === "Awarded" ? "Awarded" : o.deadline.getTime() < addDays(0).getTime() ? "Evaluating" : "Open");
export function hmCounts(s: State) {
  const toReview = ADS.reduce((n, o) => n + bidsFor(s, o.id).filter(b => b.status === "Applied").length, 0);
  const waiting = ADS.reduce((n, o) => n + bidsFor(s, o.id).filter(b => b.status === "Need Clarification").length, 0);
  return { open: ADS.filter(o => adPhase(o) === "Open").length, toReview, waiting, evaluating: ADS.filter(o => adPhase(o) === "Evaluating").length, awarded: ADS.filter(o => adPhase(o) === "Awarded").length, drafts: ADS.filter(o => adPhase(o) === "Draft").length };
}

export type AdDraft = { id?: string; title: string; loc: string; cur: string; budget: string; type: string; duration: string; summary: string; docs: string[]; crit: [string, number][]; deadline: string; contractType?: string; arrangement?: string; background?: string; purpose?: string; requirements?: string; torFile?: string; remarks?: string };
export function saveAd(d: AdDraft, publish: boolean): string {
  let id = d.id || "";
  commit(s => {
    if (!id) {
      const nums = ADS.map(o => parseInt(o.no.replace(/\D/g, ""), 10) || 0);
      const n = Math.max(1200, ...nums) + 1;
      id = "adv" + String(n).padStart(7, "0");
    }
    const prev = s.ads.find(a => a.id === id);
    const rec: AdRecord = { id, no: id.toUpperCase(), title: d.title.trim(), loc: d.loc.trim(), cur: d.cur, budget: d.budget.trim(), type: d.type, duration: d.duration.trim(), summary: d.summary.trim(), docs: d.docs, crit: d.crit,
      contractType: d.contractType?.trim() || undefined, arrangement: d.arrangement?.trim() || undefined, background: d.background?.trim() || undefined, purpose: d.purpose?.trim() || undefined, requirements: d.requirements?.trim() || undefined, torFile: d.torFile?.trim() || undefined, remarks: d.remarks?.trim() || undefined,
      deadline: new Date(d.deadline + "T23:59:00").toISOString(), published: prev && prev.state !== "Draft" ? prev.published : new Date().toISOString(), state: publish ? "Published" : "Draft" };
    if (prev) Object.assign(prev, rec); else s.ads.unshift(rec);
  });
  return id;
}

const hmNote = (s: State, adId: string, text: string, tab: Note["tab"]) => note(s, adId, text, tab);
function setBid(s: State, adId: string, key: string, fn: (b: { status: BidStatus; replyBy: string | null; comments: Comment[] }) => void, historyText?: string) {
  if (key === ME.key) { const r = s.resp[adId]; if (!r) return; const b = { status: r.status as BidStatus, replyBy: r.replyBy, comments: r.comments }; fn(b); r.status = b.status as Resp["status"]; r.replyBy = b.replyBy; if (historyText) hist(r, historyText); }
  else { const b = s.bids.find(x => x.adId === adId && x.vendor.key === key); if (b) fn(b); }
}
const hmComment = (text: string): Comment => ({ id: Math.random().toString(36).slice(2), by: "hm", text, at: new Date().toISOString() });

export function saveEval(adId: string, key: string, scores: (number | null)[], notes: string) {
  commit(s => { s.evals[evalKey(adId, key)] = { scores, notes, at: new Date().toISOString() }; });
}
export function hmReview(adId: string, key: string) {
  commit(s => { setBid(s, adId, key, b => { if (b.status === "Applied") b.status = "Under Review"; }, "Status changed to Under Review"); if (key === ME.key) hmNote(s, adId, `${oppById(adId)?.no} is now under review`, "response"); });
}
export function hmClarify(adId: string, key: string, message: string) {
  commit(s => {
    setBid(s, adId, key, b => { b.status = "Need Clarification"; b.replyBy = new Date(Date.now() + 7 * DAY).toISOString(); b.comments.push(hmComment(message)); }, "Hiring Manager requested clarification");
    if (key === ME.key) hmNote(s, adId, `Clarification requested on ${oppById(adId)?.no}`, "clarifications");
  });
}
export function hmRequestDoc(adId: string, key: string, docKey: string, reason: string) {
  commit(s => {
    const t = key === ME.key ? s.resp[adId] : s.bids.find(x => x.adId === adId && x.vendor.key === key);
    if (!t) return;
    const label = DOCS[docKey].label;
    t.flags = { ...(t.flags || {}), [docKey]: reason };
    setBid(s, adId, key, b => { b.status = "Need Clarification"; b.replyBy = new Date(Date.now() + 7 * DAY).toISOString(); b.comments.push(hmComment(`Please resubmit ${label}. ${reason}`)); }, `Hiring Manager asked to resubmit ${label}`);
    if (key === ME.key) hmNote(s, adId, `Resubmit ${label} for ${oppById(adId)?.no}`, "response");
  });
}
export function hmMessage(adId: string, key: string, message: string) {
  commit(s => { setBid(s, adId, key, b => { b.comments.push(hmComment(message)); }, "Hiring Manager commented"); if (key === ME.key) hmNote(s, adId, `New comment from Hiring Manager on ${oppById(adId)?.no}`, "clarifications"); });
}
export function hmReject(adId: string, key: string, reason: string) {
  commit(s => {
    setBid(s, adId, key, b => { b.status = "Not Awarded"; b.replyBy = null; if (reason.trim()) b.comments.push(hmComment(reason.trim())); }, "Status changed to Not Awarded");
    if (key === ME.key) hmNote(s, adId, `${oppById(adId)?.no} was not awarded to your proposal`, "response");
  });
}
/** Manual award: one winner, everyone else is not awarded, and a contract is created when the winner is the signed-in vendor. */
export function hmAward(adId: string, key: string, a: { justification: string; start: string; end: string }): string {
  let po = "";
  commit(s => {
    const o = oppById(adId); if (!o) return;
    po = "0043" + String(Math.floor(100000 + Math.random() * 899999));
    s.adMeta[adId] = { state: "Awarded", awardedTo: key, awardedAt: new Date().toISOString(), justification: a.justification.trim(), po };
    bidsFor(s, adId).forEach(b => {
      if (b.key === key) setBid(s, adId, b.key, x => { x.status = "Awarded"; x.replyBy = null; }, `Awarded. Contract PO ${po} created`);
      else if (b.status !== "Not Awarded") setBid(s, adId, b.key, x => { x.status = "Not Awarded"; x.replyBy = null; }, "Status changed to Not Awarded");
    });
    if (key === ME.key) {
      s.contracts.unshift({ po, start: new Date(a.start).toISOString(), end: new Date(a.end).toISOString() });
      hmNote(s, adId, `${o.no} was awarded to you (contract PO ${po})`, "response");
    } else if (s.resp[adId]) hmNote(s, adId, `${o.no} was not awarded to your proposal`, "response");
  });
  return po;
}
