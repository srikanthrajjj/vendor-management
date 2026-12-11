import { useEffect, useRef, useState } from "react";
import { ArrowLeft, FileText, Send, Upload } from "lucide-react";
import { Invoice, InvBucket, InvStatus, VENDOR, addDays, bucketOf, fmtDate, fmtDateTime, invCounts, isActiveContract, replyInvoice, submitInvoice, useVendor } from "./store";
import { Btn, Card, CardHead, Empty, Field, ListToolbar, Nav, PageHeader, Pager, StatCard, Tone, TonePill, fail, inputCls, ok } from "./ui";

const TONE: Record<InvStatus, Tone> = { "Action needed": "alert", Submitted: "info", "Under review": "warn", Approved: "info", Paid: "ok", Rejected: "bad" };
const BUCKET_LABEL: Record<InvBucket, string> = { mine: "Pending my action", unicef: "Pending UNICEF action", closed: "Closed invoices" };
const BUCKET_SUB: Record<InvBucket, string> = {
  mine: "UNICEF needs something from you before it can continue",
  unicef: "Invoices UNICEF is reviewing or has approved for payment",
  closed: "Invoices that were paid or rejected",
};
const money = (n: number, cur: string) => `${cur} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const PAGE = 10;
const COLS = "md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_128px]";

function Row({ i, onOpen }: { i: Invoice; onOpen: () => void }) {
  return (
    <li className={`grid grid-cols-2 ${COLS} gap-x-4 gap-y-1 items-center px-5 py-3 border-t first:border-0 border-[rgba(0,0,0,0.07)] hover:bg-[#f8fafc]`}>
      <p><button onClick={onOpen} aria-label={`Open invoice case ${i.id}`} className="text-sm font-bold text-[#0b6d96] tabular-nums hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2] rounded">{i.id}</button></p>
      <span className="md:hidden justify-self-end"><TonePill tone={TONE[i.status]}>{i.status}</TonePill></span>
      <div className="col-span-2 md:col-span-1 min-w-0"><p className="text-[13px] font-semibold text-[#1a2942] truncate">{i.invoiceNo}</p><p className="text-xs text-[#6b7c8e] truncate">{i.description}</p></div>
      <p className="text-[13px] text-[#37495f] tabular-nums"><span className="md:hidden text-[#8a97a6]">PO </span>{i.po}</p>
      <p className="text-[13px] font-semibold text-[#1a2942] tabular-nums justify-self-end md:justify-self-start">{money(i.amount, i.currency)}</p>
      <p className="text-[13px] text-[#37495f] tabular-nums col-span-2 md:col-span-1"><span className="md:hidden text-[#8a97a6]">Submitted </span>{fmtDate(i.submittedAt)}</p>
      <span className="hidden md:block justify-self-end"><TonePill tone={TONE[i.status]}>{i.status}</TonePill></span>
    </li>
  );
}
const Head = () => (
  <div className={`hidden md:grid ${COLS} gap-x-4 px-5 py-2.5 bg-[#f8fafc] border-b border-[rgba(0,0,0,0.07)] text-[11px] font-semibold uppercase tracking-wider text-[#6b7c8e]`}>
    <span>Case</span><span>Invoice</span><span>Purchase order</span><span>Amount</span><span>Submitted</span><span className="text-right">Status</span>
  </div>
);

/* ───────── Lists ───────── */
function InvoiceList({ bucket, onOpen, go }: { bucket: InvBucket; onOpen: (id: string) => void; go: Nav }) {
  const s = useVendor();
  const [q, setQ] = useState(""); const [st, setSt] = useState(""); const [sort, setSort] = useState("new"); const [page, setPage] = useState(1);
  useEffect(() => { setQ(""); setSt(""); setSort("new"); setPage(1); }, [bucket]);
  useEffect(() => setPage(1), [q, st, sort]);
  const pool = s.invoices.filter(i => bucketOf(i.status) === bucket);
  const statuses = [...new Set(pool.map(i => i.status))];
  const list = pool.filter(i => (!st || i.status === st) && `${i.id} ${i.invoiceNo} ${i.po} ${i.description}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => sort === "amount" ? b.amount - a.amount : sort === "old" ? +new Date(a.submittedAt) - +new Date(b.submittedAt) : +new Date(b.submittedAt) - +new Date(a.submittedAt));
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), cur = Math.min(page, pages);
  return (
    <>
      <PageHeader title={BUCKET_LABEL[bucket]} sub={BUCKET_SUB[bucket]} right={<Btn onClick={() => go("invoices", null, "submit")}>Submit new invoice</Btn>} />
      <div className="p-6 flex flex-col gap-5">
        <ListToolbar id="inv-q" q={q} setQ={setQ} placeholder="Search by case, invoice or PO number"
          filter={statuses.length > 1 ? { label: "Status", value: st, set: setSt, options: [["", "All"], ...statuses.map(x => [x, x] as [string, string])] } : undefined}
          extra={<><p className="text-sm text-[#37495f]"><b className="text-[#0f1f38]">{list.length}</b>{q || st ? ` of ${pool.length}` : ""} invoice{list.length === 1 && !q && !st ? "" : "s"}</p>
            <select aria-label="Sort" className={inputCls() + " !w-auto"} value={sort} onChange={e => setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option><option value="amount">Highest amount</option></select></>} />
        {list.length === 0 ? <Card><Empty title={q || st ? "No invoices match" : "Nothing here"}>{q || st ? "Clear the search or filter to see more." : bucket === "mine" ? "You have no invoices waiting on you." : undefined}</Empty></Card> : (
          <>
            <Card className="overflow-hidden"><Head /><ul>{list.slice((cur - 1) * PAGE, cur * PAGE).map(i => <Row key={i.id} i={i} onOpen={() => onOpen(i.id)} />)}</ul></Card>
            {pages > 1 && <Pager page={cur} pages={pages} setPage={n => { setPage(n); document.querySelector("main")?.scrollTo({ top: 0 }); }} from={(cur - 1) * PAGE + 1} to={Math.min(cur * PAGE, list.length)} total={list.length} />}
          </>)}
      </div>
    </>
  );
}

/* ───────── Overview ───────── */
function Overview({ onOpen, go }: { onOpen: (id: string) => void; go: Nav }) {
  const s = useVendor(); const c = invCounts(s);
  const recent = [...s.invoices].sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt)).slice(0, 6);
  return (
    <>
      <PageHeader title="My Invoices" sub="Submit invoices and follow each one through to payment" right={<Btn onClick={() => go("invoices", null, "submit")}>Submit new invoice</Btn>} />
      <div className="p-6 flex flex-col gap-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="Pending my action" count={c.mine} hint={c.mine ? "UNICEF is waiting for your reply" : "Nothing waiting on you"} tone={c.mine ? "alert" : "muted"} onClick={() => go("invoices", null, "mine")} />
          <StatCard label="Pending UNICEF action" count={c.unicef} hint="Being reviewed or approved for payment" onClick={() => go("invoices", null, "unicef")} />
          <StatCard label="Closed" count={c.closed} hint="Paid or rejected" tone="ok" onClick={() => go("invoices", null, "closed")} />
        </div>
        <Card className="overflow-hidden">
          <CardHead title="Recent invoices" sub="Latest first" />
          <Head /><ul>{recent.map(i => <Row key={i.id} i={i} onOpen={() => onOpen(i.id)} />)}</ul>
        </Card>
      </div>
    </>
  );
}

/* ───────── Detail ───────── */
function Stepper({ i }: { i: Invoice }) {
  const rejected = i.status === "Rejected";
  const steps = rejected ? ["Submitted", "Under review", "Rejected"] : ["Submitted", "Under review", "Approved", "Paid"];
  const idx = { Submitted: 0, "Action needed": 1, "Under review": 1, Approved: 2, Paid: 3, Rejected: 2 }[i.status];
  return (
    <ol className="grid bg-white border border-[rgba(0,0,0,0.08)] rounded-xl overflow-hidden" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0,1fr))` }} aria-label="Invoice progress">
      {steps.map((l, k) => {
        const done = k < idx || (i.status === "Paid" && k === idx), now = k === idx && !done;
        const warn = now && i.status === "Action needed", bad = rejected && k === idx;
        return (
          <li key={l} className={`flex items-center gap-2.5 px-4 py-3 text-xs border-r last:border-0 border-[rgba(0,0,0,0.06)] ${done || now ? "text-[#1a2942] font-semibold" : "text-[#999]"}`}>
            <span className={`w-5 h-5 rounded-full border-2 grid place-items-center text-[10px] font-bold flex-shrink-0 ${bad ? "bg-[#b3261e] border-[#b3261e] text-white" : done ? "bg-[#00833d] border-[#00833d] text-white" : warn ? "border-[#e87a1e] bg-[#fde6d8] text-[#b4440c]" : now ? "border-[#1cabe2] text-[#0b6d96]" : "border-[#d5dde6]"}`}>{bad ? "×" : done ? "✓" : warn ? "!" : k + 1}</span>
            {warn ? "Your reply needed" : l}
          </li>);
      })}
    </ol>
  );
}

function Detail({ id, onBack }: { id: string; onBack: () => void }) {
  const s = useVendor(); const i = s.invoices.find(x => x.id === id);
  const [text, setText] = useState("");
  if (!i) return <><PageHeader title="Invoice not found" right={<Btn variant="secondary" onClick={onBack}>Back</Btn>} /></>;
  const open = bucketOf(i.status) !== "closed";
  const send = () => { const t = text.trim(); if (!t) return fail("Write a message first."); replyInvoice(i.id, t); setText(""); ok(i.status === "Action needed" ? "Reply sent. The invoice is back with UNICEF." : "Message sent."); };
  const dl: [string, string][] = [["Purchase order", i.po], ["Bank account", i.bank], ["Currency", i.currency], ["Description", i.description], ["Additional information", i.info || "—"]];
  return (
    <>
      <PageHeader title={`Invoice case ${i.id}`} sub={`${i.invoiceNo} · PO ${i.po}`} right={<Btn variant="secondary" onClick={onBack}><ArrowLeft className="w-3.5 h-3.5" aria-hidden />Back</Btn>} />
      <div className="p-6 flex flex-col gap-5">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {([["Amount", money(i.amount, i.currency)], ["Invoice date", fmtDate(i.invoiceDate)], ["Submitted", fmtDate(i.submittedAt)]] as const).map(([k, v]) => <Card key={k} className="px-5 py-4"><p className="text-xs text-[#6b7c8e]">{k}</p><p className="text-lg font-extrabold text-[#0f1f38] tabular-nums mt-0.5">{v}</p></Card>)}
          <Card className="px-5 py-4"><p className="text-xs text-[#6b7c8e]">Status</p><div className="mt-1.5"><TonePill tone={TONE[i.status]}>{i.status}</TonePill></div></Card>
        </div>
        <Stepper i={i} />
        {i.status === "Action needed" && <div className="rounded-lg border border-[#f4c9ae] bg-[#fff3ec] px-4 py-3 text-xs text-[#9a3a08]" role="status">UNICEF is waiting for your reply. Read the message below and answer to keep this invoice moving.</div>}

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5 items-start">
          <div className="flex flex-col gap-5">
            <Card>
              <CardHead title="Invoice details" />
              <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                {dl.map(([k, v]) => <div key={k}><dt className="text-xs text-[#888]">{k}</dt><dd className="text-sm font-medium text-[#1a2942] mt-0.5 break-words">{v}</dd></div>)}
                <div className="sm:col-span-2"><dt className="text-xs text-[#888]">Invoice file</dt><dd className="text-sm font-medium text-[#1a2942] mt-0.5 flex items-center gap-2"><FileText className="w-4 h-4 text-[#1cabe2]" aria-hidden />{i.file}</dd></div>
              </dl>
            </Card>
            <Card>
              <CardHead title="History" />
              <ol className="px-6 py-5 border-l-2 border-[#e1e8f0] ml-6 my-2">
                {[...i.history].reverse().map((h, k) => <li key={k} className="relative pl-5 pb-4 last:pb-0"><span className="absolute -left-[31px] top-1 w-3 h-3 rounded-full border-2 border-white bg-[#1cabe2]" aria-hidden /><time className="block text-[11px] text-[#888]">{fmtDateTime(h.at)}</time><span className="text-sm text-[#1a2942]">{h.text}</span></li>)}
              </ol>
            </Card>
          </div>
          <Card>
            <CardHead title="Messages" sub={open ? "Talk to UNICEF about this invoice" : "This case is closed"} />
            <div className="px-5 py-4 flex flex-col gap-3">
              {i.messages.length === 0 && <p className="text-xs text-[#888] py-2">No messages yet.</p>}
              {i.messages.map((m, k) => (
                <div key={k} className={`max-w-[85%] rounded-xl px-4 py-2.5 border ${m.by === "vendor" ? "self-end bg-[#e9f6fc] border-transparent" : "self-start bg-white border-[rgba(0,0,0,0.1)]"}`}>
                  <p className="text-[11px] font-bold text-[#1a2942]">{m.by === "vendor" ? "You" : "UNICEF"}</p><p className="text-sm text-[#333] whitespace-pre-wrap break-words">{m.text}</p><p className="text-[10px] text-[#999] mt-1">{fmtDateTime(m.at)}</p>
                </div>))}
            </div>
            {open && (
              <div className="px-5 pb-5 border-t border-[rgba(0,0,0,0.06)] pt-4">
                <label htmlFor="inv-msg" className="block text-xs font-medium text-[#1a2942] mb-1">{i.status === "Action needed" ? "Your reply" : "Send a message"}</label>
                <textarea id="inv-msg" rows={3} className={inputCls() + " resize-y"} value={text} onChange={e => setText(e.target.value)} placeholder="Type your message" />
                <div className="flex justify-end mt-3"><Btn onClick={send}><Send className="w-3.5 h-3.5" aria-hidden />{i.status === "Action needed" ? "Send reply to UNICEF" : "Send message"}</Btn></div>
              </div>)}
          </Card>
        </div>
      </div>
    </>
  );
}

/* ───────── Submit ───────── */
const CURRENCIES = ["USD", "EUR", "GBP", "INR", "AED"];
function Submit({ go }: { go: Nav }) {
  const s = useVendor();
  const pos = s.contracts.filter(isActiveContract).map(c => c.po);
  const today = addDays(0).toISOString().slice(0, 10);
  const [f, setF] = useState({ po: "", bank: "Bank 1 · XXXXXXX7947 (USD)", invoiceNo: "", invoiceDate: "", amount: "", currency: "USD", description: "", info: "" });
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [tried, setTried] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f, v: string) => setF(p => ({ ...p, [k]: v }));
  const dup = f.invoiceNo.trim() && s.invoices.find(i => i.po === f.po && i.invoiceNo.toLowerCase() === f.invoiceNo.trim().toLowerCase());
  const err = {
    po: !f.po && "Select the purchase order this invoice is for.",
    invoiceNo: !f.invoiceNo.trim() ? "Enter the invoice number." : dup ? `You already submitted this invoice number (case ${dup.id}).` : "",
    invoiceDate: !f.invoiceDate ? "Enter the invoice date." : f.invoiceDate > today ? "The invoice date cannot be in the future." : "",
    amount: !(Number(f.amount) > 0) && "Enter an amount greater than 0.",
    description: !f.description.trim() && "Add a short description.",
    file: !file && "Attach the invoice.",
  };
  const bad = (k: keyof typeof err) => (tried && err[k]) || undefined;
  const pick = (fl?: File) => {
    if (!fl) return;
    if (fl.size > 10 * 1048576) return fail("File is larger than 10 MB");
    if (!/\.(pdf|png|jpe?g|xlsx?)$/i.test(fl.name)) return fail("Unsupported file type. Use PDF, Excel or an image.");
    setFile({ name: fl.name, size: fl.size });
  };
  const submit = () => {
    setTried(true);
    if (Object.values(err).some(Boolean)) { fail("Complete the highlighted fields."); return; }
    const id = submitInvoice({ invoiceNo: f.invoiceNo.trim(), po: f.po, amount: Number(f.amount), currency: f.currency, invoiceDate: f.invoiceDate, bank: f.bank, description: f.description.trim(), file: file!.name, info: f.info.trim() });
    ok(`Invoice submitted. Case number: ${id}. A confirmation email is in My Notifications.`, 7000);
    go("invoices", id, "unicef");
  };
  return (
    <>
      <PageHeader title="Submit new invoice" sub="One invoice per submission. UNICEF will confirm by email with a case number." />
      <div className="p-6 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <Card>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
            <Field label="Purchase order" required htmlFor="si-po" error={bad("po") || undefined}>
              <select id="si-po" className={inputCls(!!bad("po"))} value={f.po} onChange={e => set("po", e.target.value)}><option value="">Select a purchase order</option>{pos.map(p => <option key={p} value={p}>PO {p}</option>)}</select>
            </Field>
            <Field label="Bank account for payment" htmlFor="si-bank">
              <select id="si-bank" className={inputCls()} value={f.bank} onChange={e => set("bank", e.target.value)}><option>Bank 1 · XXXXXXX7947 (USD)</option></select>
            </Field>
            <Field label="Invoice number" required htmlFor="si-no" error={bad("invoiceNo") || undefined}><input id="si-no" className={inputCls(!!bad("invoiceNo"))} value={f.invoiceNo} onChange={e => set("invoiceNo", e.target.value)} /></Field>
            <Field label="Invoice date" required htmlFor="si-date" error={bad("invoiceDate") || undefined}><input id="si-date" type="date" max={today} className={inputCls(!!bad("invoiceDate"))} value={f.invoiceDate} onChange={e => set("invoiceDate", e.target.value)} /></Field>
            <Field label="Invoice amount" required htmlFor="si-amt" error={bad("amount") || undefined}><input id="si-amt" type="number" min="0" inputMode="decimal" className={inputCls(!!bad("amount"))} value={f.amount} onChange={e => set("amount", e.target.value)} /></Field>
            <Field label="Invoice currency" htmlFor="si-cur"><select id="si-cur" className={inputCls()} value={f.currency} onChange={e => set("currency", e.target.value)}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></Field>
            <div className="sm:col-span-2"><Field label="Description" required htmlFor="si-desc" error={bad("description") || undefined}><input id="si-desc" className={inputCls(!!bad("description"))} value={f.description} onChange={e => set("description", e.target.value)} placeholder="What is this invoice for?" /></Field></div>
            <div className="sm:col-span-2">
              <p className="text-xs font-medium text-[#1a2942] mb-1"><span className="text-red-500 mr-0.5" aria-hidden>*</span>Invoice file</p>
              <div className={`flex items-center gap-3 flex-wrap rounded-lg border-[1.5px] border-dashed px-4 py-3 ${bad("file") ? "border-red-500" : "border-[rgba(0,0,0,0.14)]"}`}
                onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
                <input ref={input} type="file" id="si-file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,.xls,.xlsx" onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} />
                <Btn size="sm" variant="secondary" onClick={() => input.current?.click()}><Upload className="w-3 h-3" aria-hidden />{file ? "Replace file" : "Upload invoice"}</Btn>
                {file ? <span className="text-sm text-[#1a2942] font-medium break-all flex items-center gap-1.5"><FileText className="w-4 h-4 text-[#1cabe2]" aria-hidden />{file.name}</span> : <span className="text-xs text-[#888]">PDF, Excel or image, up to 10 MB. Drop a file here.</span>}
              </div>
              {bad("file") && <p className="text-xs text-red-600 font-medium mt-1" role="alert">{bad("file")}</p>}
            </div>
            <div className="sm:col-span-2"><Field label="Additional information (optional)" htmlFor="si-info"><textarea id="si-info" rows={3} className={inputCls() + " resize-y"} value={f.info} onChange={e => set("info", e.target.value)} /></Field></div>
          </div>
          <div className="flex gap-3 px-5 py-4 border-t border-[rgba(0,0,0,0.07)]"><Btn onClick={submit}>Submit invoice</Btn><Btn variant="secondary" onClick={() => go("invoices")}>Cancel</Btn></div>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-bold text-[#1a2942] mb-2">Before you submit</h2>
          <ul className="list-disc pl-4 text-xs text-[#555] flex flex-col gap-1.5">
            <li>Choose the purchase order the goods or services were delivered against.</li>
            <li>The invoice amount and currency should match what you delivered.</li>
            <li>The invoice number must be new. Duplicates are blocked.</li>
            <li>You get an email with a case number as soon as it is submitted.</li>
            <li>Track it under Pending UNICEF action until it is paid.</li>
          </ul>
          <p className="text-xs text-[#888] mt-3">Submitting as <b className="text-[#1a2942]">{VENDOR.name}</b>.</p>
        </Card>
      </div>
    </>
  );
}

/* ───────── Router ───────── */
export default function Invoices({ tab, focus, go }: { tab: string; focus: string | null; go: Nav }) {
  const [sel, setSel] = useState<string | null>(focus);
  useEffect(() => setSel(focus), [focus, tab]);
  const open = (id: string) => { setSel(id); document.querySelector("main")?.scrollTo({ top: 0 }); };
  if (sel) return <Detail id={sel} onBack={() => { setSel(null); if (focus) go("invoices", null, tab); }} />;
  if (tab === "submit") return <Submit go={go} />;
  if (tab === "mine" || tab === "unicef" || tab === "closed") return <InvoiceList bucket={tab} onOpen={open} go={go} />;
  return <Overview onOpen={open} go={go} />;
}
