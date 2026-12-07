import { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { toast } from "sonner";
import type { Status } from "./store";

/** Saves a small text file from the browser. Used for prototype templates and TOR files. */
export function downloadText(name: string, body: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/plain" })); a.download = /\.\w+$/.test(name) ? name : name + ".txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const CYAN = "#1cabe2";
export const INK = "#1a2942";
export type Nav = (section: string, oppId?: string | null, tab?: string) => void;

const PILL: Record<Status, string> = {
  Available: "bg-[#e3f4fb] text-[#0b6d96]",
  Draft: "bg-[#eef1f5] text-[#5c7490]",
  Applied: "bg-[#e6eaf7] text-[#374ea2]",
  "Under Review": "bg-[#fff4cf] text-[#8a5a00]",
  "Need Clarification": "bg-[#fde6d8] text-[#b4440c]",
  Awarded: "bg-[#dff3e8] text-[#00693a]",
  "Not Awarded": "bg-[#fbe3e1] text-[#b3261e]",
  Closed: "bg-[#eef1f5] text-[#5c7490]",
};
export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${PILL[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{status}
    </span>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="px-8 py-6 bg-white border-b border-[rgba(0,0,0,0.08)] flex items-start justify-between gap-4 flex-wrap">
      <div>
        <h1 className="text-lg font-bold text-[#1a2942]">{title}</h1>
        {sub && <p className="text-xs text-[#888] mt-0.5">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Crumbs({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#888] mb-5 flex-wrap">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight className="w-3 h-3" aria-hidden />}
          {it.onClick ? <button onClick={it.onClick} className="hover:underline" style={{ color: CYAN }}>{it.label}</button>
            : <span className="text-[#333] font-medium">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`bg-white rounded-xl border border-[rgba(0,0,0,0.08)] ${className}`} style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
      {children}
    </section>
  );
}
export function CardHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[rgba(0,0,0,0.07)]">
      <div>
        <h2 className="text-base font-bold text-[#1a2942]">{title}</h2>
        {sub && <p className="text-xs text-[#888] mt-0.5">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost"; size?: "sm" | "md" };
export function Btn({ variant = "primary", size = "md", className = "", style, ...p }: BtnProps) {
  const base = "inline-flex items-center justify-center gap-1.5 font-semibold rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2]";
  const sz = size === "sm" ? "text-xs px-3 py-1.5" : "text-sm px-4 py-2";
  const v = variant === "primary" ? "text-white hover:enabled:opacity-90"
    : variant === "secondary" ? "border border-[#1cabe2] text-[#0b6d96] bg-white hover:enabled:bg-[#f0f9fd]"
    : "text-[#0b6d96] hover:enabled:bg-[#eef6fb]";
  return <button {...p} className={`${base} ${sz} ${v} ${className}`} style={variant === "primary" ? { backgroundColor: CYAN, ...style } : style} />;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="text-sm font-semibold text-[#1a2942]">{title}</p>
      {children && <p className="text-xs text-[#888] mt-1">{children}</p>}
    </div>
  );
}

export function Field({ label, required, error, children, htmlFor }: { label: string; required?: boolean; error?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-[#1a2942] mb-1">
        {required && <span className="text-red-500 mr-0.5" aria-hidden>*</span>}{label}
      </label>
      {children}
      {error && <p className="text-xs text-red-600 font-medium mt-1" role="alert">{error}</p>}
    </div>
  );
}
export const inputCls = (err?: boolean) =>
  `w-full border rounded px-3 py-2 text-sm text-[#333] outline-none bg-white transition-colors focus:border-[#1cabe2] disabled:bg-[#f4f7fb] disabled:text-[#777] ${err ? "border-red-500" : "border-[rgba(0,0,0,0.18)]"}`;

/* The host Toaster never auto-dismisses, so vendor toasts set their own duration. */
export const ok = (m: string, ms = 3500) => toast.success(m, { duration: ms });
export const fail = (m: string) => toast.error(m, { duration: 5000 });

/* Filter tabs: large pills, the active one filled in brand cyan */
export function PillTabs<T extends string>({ items, value, onChange, label }: { items: { key: T; label: string; count?: number }[]; value: T; onChange: (k: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-2 px-5 py-4 border-b border-[rgba(0,0,0,0.07)] overflow-x-auto overflow-y-hidden no-scrollbar">
      {items.map(it => {
        const on = it.key === value;
        return (
          <button key={it.key} role="tab" aria-selected={on} onClick={() => onChange(it.key)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2] ${on ? "bg-[#1cabe2] text-[#06243a]" : "bg-[#eef4f9] text-[#3a4a5c] hover:bg-[#dcecf7]"}`}>
            {it.label}
            {it.count !== undefined && <span className={`min-w-[22px] rounded-full px-1.5 py-0.5 text-[11px] leading-none text-center font-bold ${on ? "bg-white/70 text-[#06243a]" : "bg-white text-[#5c7490]"}`}>{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* 1 … 4 5 [6] 7 8 … 20 */
function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const lo = Math.max(2, page - 1), hi = Math.min(pages - 1, page + 1);
  if (lo > 2) out.push("…");
  for (let i = lo; i <= hi; i++) out.push(i);
  if (hi < pages - 1) out.push("…");
  out.push(pages);
  return out;
}

export function Pager({ page, pages, setPage, from, to, total }: { page: number; pages: number; setPage: (n: number) => void; from: number; to: number; total: number }) {
  const btn = "min-w-9 h-9 px-2 rounded-lg text-sm font-semibold grid place-items-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1cabe2] disabled:opacity-40 disabled:cursor-not-allowed";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 flex-wrap">
      <p className="text-sm text-[#37495f]">Showing <b className="text-[#0f1f38]">{from}–{to}</b> of <b className="text-[#0f1f38]">{total}</b></p>
      <div className="flex items-center gap-1">
        <button className={`${btn} text-[#0b5878] hover:enabled:bg-[#e1f0fa]`} disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft className="w-4 h-4" aria-hidden /></button>
        {pageList(page, pages).map((p, i) => p === "…"
          ? <span key={"e" + i} className="px-1 text-[#8a97a6]" aria-hidden>…</span>
          : <button key={p} onClick={() => setPage(p)} aria-current={p === page ? "page" : undefined} aria-label={`Page ${p}`}
              className={`${btn} ${p === page ? "bg-[#1cabe2] text-[#06243a]" : "text-[#3a4a5c] hover:bg-[#e1f0fa]"}`}>{p}</button>)}
        <button className={`${btn} text-[#0b5878] hover:enabled:bg-[#e1f0fa]`} disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight className="w-4 h-4" aria-hidden /></button>
      </div>
    </nav>
  );
}


/* Coloured status pill for statuses that are not opportunity statuses (invoices, data updates, mail). */
export type Tone = "ok" | "info" | "warn" | "alert" | "bad" | "muted";
const TONE: Record<Tone, string> = {
  ok: "bg-[#dff3e8] text-[#00693a]", info: "bg-[#e3f4fb] text-[#0b6d96]", warn: "bg-[#fff4cf] text-[#8a5a00]",
  alert: "bg-[#fde6d8] text-[#b4440c]", bad: "bg-[#fbe3e1] text-[#b3261e]", muted: "bg-[#eef1f5] text-[#5c7490]",
};
export function TonePill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE[tone]}`}><span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{children}</span>;
}

/* Search box with an optional filter select, shared by the case lists. */
export function ListToolbar({ id, q, setQ, placeholder, filter, extra }: {
  id: string; q: string; setQ: (v: string) => void; placeholder: string;
  filter?: { label: string; value: string; set: (v: string) => void; options: [string, string][] }; extra?: ReactNode;
}) {
  return (
    <Card className="p-4 flex items-center gap-4 flex-wrap">
      <div className="relative flex-1 min-w-[240px] max-w-xl">
        <label htmlFor={id} className="sr-only">{placeholder}</label>
        <input id={id} className={inputCls() + " pr-9"} placeholder={placeholder} value={q} onChange={e => setQ(e.target.value)} />
        <Search className="w-4 h-4 text-[#888] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden />
      </div>
      <div className="flex items-center gap-3 ml-auto flex-wrap">
        {extra}
        {filter && (
          <div className="flex items-center gap-2">
            <label htmlFor={id + "-f"} className="text-sm text-[#37495f]">{filter.label}</label>
            <select id={id + "-f"} className={inputCls() + " !w-auto"} value={filter.value} onChange={e => filter.set(e.target.value)}>
              {filter.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>)}
      </div>
    </Card>
  );
}

/* Overview card: a count, what it means, and where it leads. */
export function StatCard({ label, count, hint, tone = "info", onClick }: { label: string; count: number; hint: string; tone?: "info" | "alert" | "ok" | "muted"; onClick: () => void }) {
  const ring = { info: "hover:border-[#1cabe2]", alert: "border-[#f4c9ae] bg-[#fff8f3] hover:border-[#e87a1e]", ok: "hover:border-[#00833d]", muted: "hover:border-[#9fb3c4]" }[tone];
  const num = { info: "text-[#0f1f38]", alert: "text-[#b4440c]", ok: "text-[#0f1f38]", muted: "text-[#0f1f38]" }[tone];
  return (
    <button onClick={onClick} className={`text-left bg-white rounded-xl border border-[rgba(0,0,0,0.08)] px-5 py-4 transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#1cabe2] ${ring}`} style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
      <span className={`block text-3xl font-extrabold tabular-nums leading-none ${num}`}>{count}</span>
      <span className="block text-sm font-semibold text-[#1a2942] mt-2">{label}</span>
      <span className="block text-xs text-[#6b7c8e] mt-0.5">{hint}</span>
    </button>
  );
}
