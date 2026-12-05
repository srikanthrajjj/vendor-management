import type { DataUpdate, Invoice, InvStatus, Mail } from "./store";

/* Sample data for invoices, data updates and the email-style notifications they produce. */
const DAY = 864e5;
const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();
const BANK = "Bank 1 · XXXXXXX7947 (USD)";

type InvSeed = [id: string, no: string, po: string, amount: number, invAgo: number, subAgo: number, status: InvStatus, desc: string];
const INVOICES: InvSeed[] = [
  ["CIC0062512", "INV-2026-131", "0043470738", 6800, 4, 1, "Submitted", "School kits, second delivery"],
  ["CIC0062501", "INV-2026-118", "0043468641", 4200, 9, 3, "Action needed", "Cold chain equipment, installation phase"],
  ["CIC0062488", "25458745", "0043463236", 500, 12, 6, "Under review", "Training sessions for health workers"],
  ["CIC0062476", "25458733", "0043461864", 1212, 16, 10, "Approved", "Spare parts kit"],
  ["CIC0062438", "INV-2026-102", "0043470738", 9450, 33, 28, "Paid", "School kits, first delivery"],
  ["CIC0062431", "INV-2026-097", "0043468641", 3100, 46, 41, "Paid", "Cold chain equipment, design phase"],
  ["CIC0062419", "INV-2026-091", "0043463236", 2750, 62, 57, "Paid", "Water purification units, batch 2"],
  ["CIC0062407", "INV-2026-084", "0043461864", 8900, 79, 74, "Paid", "Laptops for learning centres"],
  ["CIC0062395", "INV-2026-076", "0043470738", 1980, 101, 96, "Paid", "Delivery to final destination"],
  ["CIC0062388", "25458733-A", "0043461864", 1212, 115, 110, "Rejected", "Spare parts kit (duplicate)"],
];

export function seedInvoices(): Invoice[] {
  return INVOICES.map(([id, invoiceNo, po, amount, invAgo, subAgo, status, description]) => {
    const history = [{ at: ago(subAgo), text: "Invoice submitted" }];
    const messages: Invoice["messages"] = [];
    if (status !== "Submitted") history.push({ at: ago(subAgo - 1), text: "Moved to Under review" });
    if (status === "Action needed") {
      history.push({ at: ago(1), text: "UNICEF asked for more information" });
      messages.push({ by: "unicef", at: ago(1), text: "The invoice date is earlier than the goods receipt date on the purchase order. Please confirm the delivery date or upload a corrected invoice." });
    }
    if (status === "Approved") history.push({ at: ago(3), text: "Invoice approved for payment" });
    if (status === "Paid") { history.push({ at: ago(subAgo - 6), text: "Invoice approved for payment" }, { at: ago(subAgo - 12), text: "Payment sent to your bank account" }); }
    if (status === "Rejected") {
      history.push({ at: ago(subAgo - 4), text: "Invoice rejected" });
      messages.push({ by: "unicef", at: ago(subAgo - 4), text: "This invoice duplicates INV-2026-084 (case CIC0062407), which was already paid. Submit a new invoice only for new deliveries." });
    }
    return { id, invoiceNo, po, amount, currency: "USD", invoiceDate: ago(invAgo), submittedAt: ago(subAgo), status, bank: BANK, description, file: `Invoice-${invoiceNo}.pdf`, info: "", messages, history };
  });
}

type DuSeed = [id: string, title: string, area: string, ago: number, status: DataUpdate["status"], changes: [string, string, string][], extra?: Partial<DataUpdate>];
const UPDATES: DuSeed[] = [
  ["VENC0001521", "Contact details update", "Contact", 2, "Open", [["Phone", "+91 98765 43210", "+91 90000 11111"]]],
  ["VENC0001519", "Bank account added", "Banking", 4, "Open", [["Bank name", "—", "Bank 4"], ["Account number", "—", "XXXXXXX2210"]], { proof: "Bank-letter-Bank4.pdf" }],
  ["VENC0001514", "Experience added", "Experience", 8, "Open", [["Role", "—", "Procurement Lead, UNICEF Supply Hub (2019 – 2021)"]]],
  ["VENC0001510", "Bank details replacement", "Banking", 13, "Suspended", [["Account number", "XXXXXXX6408", "XXXXXXX7731"]],
    { proof: "Bank-statement.pdf", note: "Paused until you send a bank letter that shows the account holder name. Reply by opening the case or contact support." }],
  ["VENC0001506", "Basic information update", "Basic Information", 20, "Rejected", [["Date of birth", "12 Apr 1988", "14 Apr 1988"]],
    { proof: "Passport-scan.pdf", note: "The supporting document shows 12 Apr 1988. Submit a document that matches the new date of birth." }],
  ["VENC0001480", "Bank details replacement", "Banking", 33, "Completed", [["Bank name", "Bank 2", "Bank 3"], ["Account number", "XXXXXXX1198", "XXXXXXX6408"]], { proof: "Bank-letter-Bank3.pdf" }],
  ["VENC0001475", "Basic information update", "Basic Information", 45, "Completed", [["Tax ID", "ABCPH0000K", "ABCPH1234K"]], { proof: "Tax-Compliance-Certificate.pdf" }],
  ["VENC0001271", "Contact details update", "Contact", 61, "Completed", [["City", "Mysuru", "Bengaluru"], ["Postal code", "570001", "560001"]]],
  ["VENC0001137", "Professional skills update", "Professional Skills", 80, "Completed", [["Skill added", "—", "Contract management (Expert)"]]],
  ["VENC0001136", "Education update", "Education", 80, "Completed", [["Degree added", "—", "MBA, Supply Chain Management (2014)"]]],
  ["VENC0001098", "Supporting document added", "Supporting Documents", 120, "Completed", [["Document", "—", "Company-Registration-Certificate.pdf"]]],
  ["VENC0001064", "Contact details update", "Contact", 150, "Completed", [["Alternate phone", "—", "+91 90000 22222"]]],
];

export function seedUpdates(): DataUpdate[] {
  return UPDATES.map(([id, title, area, a, status, ch, extra]) => {
    const history = [{ at: ago(a), text: "Request submitted" }, { at: ago(a), text: "Sent to UNICEF for verification" }];
    if (status === "Completed") history.push({ at: ago(Math.max(0, a - 3)), text: "Verified and applied to your vendor record" });
    if (status === "Rejected") history.push({ at: ago(Math.max(0, a - 2)), text: "Request rejected" });
    if (status === "Suspended") history.push({ at: ago(Math.max(0, a - 5)), text: "Request suspended, waiting for your input" });
    return { id, title, area, submittedAt: ago(a), status, changes: ch.map(([label, from, to]) => ({ label, from, to })), history, ...extra };
  });
}

/* ───── email-style notifications ───── */
const SIGN = ["Kind regards,", "UNICEF GSSC Team"];
export const mailLines = {
  invoiceReceived: (name: string, c: string) => [`Dear ${name},`, "Thank you for submitting your invoice on the UNICEF Vendor Portal.", `Case Number: ${c}`, "The case is under review and no further action is required from you at this point.", "To monitor the progress of the invoice, open My Invoices on the UNICEF Vendor Portal.", ...SIGN],
  invoiceAction: (name: string, c: string) => [`Dear ${name},`, `UNICEF needs more information to continue processing invoice case ${c}.`, `Case Number: ${c}`, "Please open My Invoices, then Pending my action, and reply to the message from UNICEF.", ...SIGN],
  invoiceApproved: (name: string, c: string) => [`Dear ${name},`, `Invoice case ${c} has been approved and is scheduled for payment.`, `Case Number: ${c}`, "No action is required from you.", ...SIGN],
  invoicePaid: (name: string, c: string) => [`Dear ${name},`, `Payment for invoice case ${c} has been sent to your bank account.`, `Case Number: ${c}`, "Allow your bank a few working days to show the funds.", ...SIGN],
  invoiceRejected: (name: string, c: string) => [`Dear ${name},`, `Invoice case ${c} was rejected.`, `Case Number: ${c}`, "Open the case to read the reason. You can submit a new invoice at any time.", ...SIGN],
  dataReceived: (name: string, c: string, title: string) => [`Dear ${name},`, `We received your request: ${title}.`, `Case Number: ${c}`, "UNICEF will verify the change and let you know. No action is needed from you right now.", ...SIGN],
  dataCompleted: (name: string, c: string, title: string) => [`Dear ${name},`, `Your request "${title}" has been verified and applied to your vendor record.`, `Case Number: ${c}`, ...SIGN],
  dataRejected: (name: string, c: string, title: string) => [`Dear ${name},`, `Your request "${title}" was rejected.`, `Case Number: ${c}`, "Open the case to read the reason and submit a corrected request.", ...SIGN],
  dataSuspended: (name: string, c: string, title: string) => [`Dear ${name},`, `Your request "${title}" is on hold and needs your input.`, `Case Number: ${c}`, "Open the case to see what UNICEF needs.", ...SIGN],
};

export function seedMails(name: string, invoices: Invoice[], updates: DataUpdate[]): Mail[] {
  const m = (kind: Mail["kind"], subject: string, at: string, caseNo: string, lines: string[], link: Mail["link"], read: boolean): Mail =>
    ({ id: `${caseNo}-${subject.length}-${at.slice(5, 16)}`, kind, subject, at, caseNo, lines, link, read });
  const out: Mail[] = [];
  invoices.forEach(i => {
    const b = i.status === "Action needed" ? "mine" : i.status === "Paid" || i.status === "Rejected" ? "closed" : "unicef";
    const link = { section: "invoices", id: i.id, tab: b };
    const old = Date.now() - new Date(i.submittedAt).getTime() > 14 * DAY;
    out.push(m("invoices", `Invoice case ${i.id} received by UNICEF for ${name}`, i.submittedAt, i.id, mailLines.invoiceReceived(name, i.id), link, old || i.status !== "Submitted"));
    if (i.status === "Action needed") out.push(m("invoices", `Action required on invoice case ${i.id}`, ago(1), i.id, mailLines.invoiceAction(name, i.id), link, false));
    if (i.status === "Approved") out.push(m("invoices", `Invoice case ${i.id} approved`, ago(3), i.id, mailLines.invoiceApproved(name, i.id), link, false));
    if (i.status === "Paid") out.push(m("invoices", `Invoice case ${i.id} paid`, ago(Math.max(0, Math.round((Date.now() - new Date(i.submittedAt).getTime()) / DAY) - 12)), i.id, mailLines.invoicePaid(name, i.id), link, true));
    if (i.status === "Rejected") out.push(m("invoices", `Invoice case ${i.id} rejected`, ago(106), i.id, mailLines.invoiceRejected(name, i.id), link, true));
  });
  updates.forEach(u => {
    const b = u.status.toLowerCase();
    const link = { section: "dataupdates", id: u.id, tab: b };
    const days = Math.round((Date.now() - new Date(u.submittedAt).getTime()) / DAY);
    out.push(m("cases", `${u.title} case ${u.id} received`, u.submittedAt, u.id, mailLines.dataReceived(name, u.id, u.title), link, days > 7));
    if (u.status === "Completed") out.push(m("cases", `${u.title} case ${u.id} completed`, ago(Math.max(0, days - 3)), u.id, mailLines.dataCompleted(name, u.id, u.title), link, true));
    if (u.status === "Rejected") out.push(m("cases", `${u.title} case ${u.id} rejected`, ago(Math.max(0, days - 2)), u.id, mailLines.dataRejected(name, u.id, u.title), link, false));
    if (u.status === "Suspended") out.push(m("cases", `${u.title} case ${u.id} needs your input`, ago(Math.max(0, days - 5)), u.id, mailLines.dataSuspended(name, u.id, u.title), link, false));
  });
  return out.sort((a, b) => +new Date(b.at) - +new Date(a.at));
}
