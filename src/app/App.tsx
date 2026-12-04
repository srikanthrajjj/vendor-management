import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import ImportedHeader, { HeaderInfo } from "@/imports/Header";
import HMModule from "@/app/vendor/HM";
import Landing from "@/app/vendor/Landing";
import { toast } from "sonner";
import { Toaster } from "sonner";
import {
  Bell, FileText, User, Briefcase, ChevronRight, ChevronDown,
  Plus, Info, Eye, MoreVertical, Landmark, X, HelpCircle,
  Upload, Pencil, RefreshCw, CheckCircle2, ArrowRight, Check, Trash2, AlertTriangle,
  Home, Megaphone, ClipboardList, FileSignature, Receipt, Award, PlusCircle,
} from "lucide-react";
import VendorModule from "@/app/vendor";
import ProfileSection, { HeaderAction, PROFILE_SUB } from "@/app/vendor/Profile";
import { actionItems, addDataUpdate, allUnread, duCounts, hmCounts, invCounts, unreadByKind, useVendor } from "@/app/vendor/store";

const CYAN = "#1cabe2";
const NAVY = "#1a3055";

// ─── Types ──────────────────────────────────────────────────────
type BankEntry = {
  id: number;
  name: string;
  account: string;
  key: string;
  type: string;
  currency: string;
  isDefault: boolean;
  status: "active" | "removed" | "pending_reinstatement" | "pending_verification";
  accountHolder: string;
  routingNo: string;
  swiftCode: string;
  iban: string;
  country: string;
};

type FormData = {
  bankName: string; accountHolder: string; bankAccount: string; routingNo: string;
  bankCountry: string; currency: string; swiftCode: string; accountType: string; iban: string;
};

const BLANK_FORM: FormData = {
  bankName: "", accountHolder: "", bankAccount: "", routingNo: "",
  bankCountry: "", currency: "US Dollar", swiftCode: "", accountType: "Saving account", iban: "",
};

// ─── Initial data (only Bank 1 active, Bank 3 removed) ──────────
const INITIAL_BANKS: BankEntry[] = [
  { id: 1, name: "Bank 1", account: "XXXXXXX7947", key: "ICIC9987", type: "Saving Account", currency: "USD", isDefault: true, status: "active", accountHolder: "Shirin Haghi", routingNo: "", swiftCode: "", iban: "", country: "India" },
  { id: 3, name: "Bank 3", account: "XXXXXXX6408", key: "HDFC8876", type: "Current Account", currency: "USD", isDefault: false, status: "removed", accountHolder: "Shirin Haghi", routingNo: "", swiftCode: "", iban: "", country: "India" },
];

const COL_HEADERS = ["Bank Name", "Account Number", "Bank Key", "Account Type", "Currency", "Actions"];
const CURRENCIES = ["US Dollar","Euro","British Pound","Indian Rupee","UAE Dirham","Afghani","Swiss Franc","Australian Dollar","Canadian Dollar","Japanese Yen"];
const ACCOUNT_TYPES = ["Saving account","Current account","Checking account","Fixed deposit"];
const COUNTRIES = ["Afghanistan","Australia","Canada","France","Germany","India","Japan","United Kingdom","United States","UAE"];
const PREVIEW_COLS: string[] = [];

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "opportunities", label: "Opportunities", icon: Megaphone },
  { id: "applications", label: "My Applications", icon: ClipboardList },
  { id: "contracts", label: "My Contracts", icon: FileSignature, children: [{ label: "Active", key: "active", live: true }, { label: "Expired", key: "expired", live: true }] },
  { id: "invoices", label: "My Invoices", icon: Receipt, children: [{ label: "Submit new invoice", key: "submit", live: true }, { label: "Pending my action", key: "mine", live: true }, { label: "Pending UNICEF action", key: "unicef", live: true }, { label: "Closed invoices", key: "closed", live: true }] },
  { id: "notifications", label: "My Notifications", icon: Bell, children: [{ label: "Opportunities", key: "opportunities", live: true }, { label: "Invoices", key: "invoices", live: true }, { label: "Cases", key: "cases", live: true }] },
  { id: "dataupdates", label: "My Data Updates", icon: RefreshCw, children: [{ label: "Open", key: "open", live: true }, { label: "Completed", key: "completed", live: true }, { label: "Rejected", key: "rejected", live: true }, { label: "Suspended", key: "suspended", live: true }] },
  { id: "profile", label: "My Profile", icon: User, children: ["Basic Information","Experience","Contact","Education","Professional Skills","Banking","Supporting Documents"].map(l => ({ label: l, key: l, live: true })) },
];

const hmNav = [
  { id: "hm-dashboard", label: "Overview", icon: Home },
  { id: "hm-ads", label: "Advertisements", icon: Megaphone },
  { id: "hm-publish", label: "Publish new advertisement", icon: PlusCircle },
  { id: "hm-awards", label: "Awards", icon: Award },
] as typeof navItems;
const HM_INFO = { product: "Hiring Manager Console", name: "Hiring Manager", initials: "HM" };
const VENDOR_INFO = { product: "Vendor Portal", name: "Shirin Haghi", initials: "SH" };

// ─── Field helper ────────────────────────────────────────────────
function useField(form: FormData, setForm: React.Dispatch<React.SetStateAction<FormData>>) {
  return (id: keyof FormData) => ({
    value: form[id],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm(prev => ({ ...prev, [id]: e.target.value })),
  });
}

// ─── View Bank Modal ─────────────────────────────────────────────
function ViewBankModal({ bank, onClose }: { bank: BankEntry; onClose: () => void }) {
  function ReadOnlyField({ label, value }: { label: string; value: string }) {
    return (
      <div>
        <label className="block text-xs font-medium text-[#1a2942] mb-1">{label}</label>
        <div className="w-full border border-[rgba(0,0,0,0.12)] rounded px-3 py-2 text-sm text-[#333] bg-[#f8fafc]">{value || "—"}</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.45)" }}>
      <div className="bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden" style={{ width: "780px", maxWidth: "95vw", maxHeight: "92vh" }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(0,0,0,0.08)]">
          <h2 className="text-base font-bold text-[#1a2942]">View Bank Account</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#f0f4f8] transition-colors text-[#888]"><X className="w-4 h-4" /></button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-sm font-semibold text-[#1a2942]">Bank Details</span>
            <HelpCircle className="w-3.5 h-3.5 text-[#aaa]" />
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-4">
            {/* Left */}
            <div className="flex flex-col gap-4">
              <ReadOnlyField label="Name of Bank" value={bank.name} />
              <ReadOnlyField label="Bank Account" value={bank.account} />
              <ReadOnlyField label="Bank Country" value={bank.country} />
            </div>
            {/* Right */}
            <div className="flex flex-col gap-4">
              <ReadOnlyField label="Account Holder" value={bank.accountHolder} />
              <ReadOnlyField label="Routing No / Branch code / Bank key" value={bank.routingNo || bank.key} />
              <ReadOnlyField label="Bank Account Currency" value={bank.currency} />
              <ReadOnlyField label="SWIFT Code" value={bank.swiftCode} />
              <ReadOnlyField label="Bank Account Type" value={bank.type} />
              <ReadOnlyField label="IBAN" value={bank.iban} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[rgba(0,0,0,0.08)] bg-[#fafbfc]">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-white rounded-lg hover:opacity-90" style={{ backgroundColor: CYAN }}>Close</button>
        </div>
      </div>
    </div>
  );
}

// ─── Bank Form Helpers ─────────────────────────────────────────
function BankLabel({ required, children }: { required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-medium text-[#1a2942] mb-1">
      {required && <span className="text-red-500 mr-0.5">*</span>}{children}
    </label>
  );
}

function BankInput({ id, value, onChange }: { id: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <input type="text" className="w-full border border-[rgba(0,0,0,0.18)] rounded px-3 py-2 text-sm text-[#333] outline-none focus:border-[#1cabe2] transition-colors" value={value} onChange={onChange} />
  );
}

function BankSelect({ id, value, onChange, options, showEmpty }: { id: string; value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; options: string[]; showEmpty?: boolean }) {
  return (
    <div className="relative">
      <select className="w-full border border-[rgba(0,0,0,0.18)] rounded px-3 py-2 text-sm text-[#333] outline-none focus:border-[#1cabe2] appearance-none bg-white transition-colors" value={value} onChange={onChange}>
        {showEmpty && <option value=""></option>}
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown className="w-3.5 h-3.5 text-[#888] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    </div>
  );
}

// ─── Add / Edit Bank Modal ───────────────────────────────────────
function BankFormModal({ editBank, onSave, onClose }: {
  editBank?: BankEntry;
  onSave: (data: FormData) => void;
  onClose: () => void;
}) {
  const isEdit = !!editBank;
  const [showCurrencyNote, setShowCurrencyNote] = useState(true);
  const [showProofNote, setShowProofNote] = useState(true);
  const [form, setForm] = useState<FormData>(
    editBank ? {
      bankName: editBank.name, accountHolder: editBank.accountHolder,
      bankAccount: editBank.account, routingNo: editBank.routingNo,
      bankCountry: editBank.country, currency: editBank.currency,
      swiftCode: editBank.swiftCode, accountType: editBank.type, iban: editBank.iban,
    } : BLANK_FORM
  );
  const field = useField(form, setForm);

  const isValid = form.bankName && form.accountHolder && form.bankAccount && form.bankCountry && form.currency;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.45)" }}>
      <div className="bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden" style={{ width: "780px", maxWidth: "95vw", maxHeight: "92vh" }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(0,0,0,0.08)]">
          <h2 className="text-base font-bold text-[#1a2942]">{isEdit ? "Edit Bank Account" : "Add Bank Account"}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#f0f4f8] transition-colors text-[#888]"><X className="w-4 h-4" /></button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-sm font-semibold text-[#1a2942]">Bank Details</span>
            <HelpCircle className="w-3.5 h-3.5 text-[#aaa]" />
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-5">
            {/* Left Column */}
            <div className="flex flex-col gap-5">
              <div>
                <BankLabel required>Name of Bank</BankLabel>
                <BankInput id="bankName" value={form.bankName} onChange={field("bankName").onChange} />
              </div>
              <div>
                <BankLabel required>Account Holder</BankLabel>
                <BankInput id="accountHolder" value={form.accountHolder} onChange={field("accountHolder").onChange} />
              </div>
              <div>
                <BankLabel required>Bank Account</BankLabel>
                <BankInput id="bankAccount" value={form.bankAccount} onChange={field("bankAccount").onChange} />
              </div>
              <div>
                <BankLabel>Bank Account Type</BankLabel>
                <BankSelect id="accountType" value={form.accountType} onChange={field("accountType").onChange} options={ACCOUNT_TYPES} />
              </div>
              <div>
                <BankLabel>IBAN</BankLabel>
                <BankInput id="iban" value={form.iban} onChange={field("iban").onChange} />
              </div>
            </div>
            {/* Right Column */}
            <div className="flex flex-col gap-5">
              <div>
                <BankLabel required>Bank Country</BankLabel>
                <BankSelect id="bankCountry" value={form.bankCountry} onChange={field("bankCountry").onChange} options={COUNTRIES} showEmpty />
              </div>
              <div>
                <BankLabel>Routing No / Branch Code / Bank Key</BankLabel>
                <BankInput id="routingNo" value={form.routingNo} onChange={field("routingNo").onChange} />
              </div>
              <div>
                <BankLabel>SWIFT Code</BankLabel>
                <BankInput id="swiftCode" value={form.swiftCode} onChange={field("swiftCode").onChange} />
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <label className="text-xs font-medium text-[#1a2942]"><span className="text-red-500 mr-0.5">*</span>Bank Account Currency</label>
                  <HelpCircle className="w-3 h-3 text-[#aaa]" />
                </div>
                {showCurrencyNote && (
                  <div className="relative text-xs text-[#555] bg-[#f5f5f5] border border-[rgba(0,0,0,0.1)] rounded p-3 mb-2 leading-relaxed pr-7">
                    If you nominate a bank account currency other than the Purchase Order currency, bank charges applied by the beneficiary or intermediary bank is not covered by UNICEF.
                    <button onClick={() => setShowCurrencyNote(false)} className="absolute top-2 right-2 text-[#aaa] hover:text-[#555]"><X className="w-3.5 h-3.5" /></button>
                  </div>
                )}
                <BankSelect id="currency" value={form.currency} onChange={field("currency").onChange} options={CURRENCIES} />
              </div>
              {!isEdit && (
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-xs font-medium text-[#1a2942]"><span className="text-red-500 mr-0.5">*</span>Add Proof of Bank account</span>
                    <HelpCircle className="w-3 h-3 text-[#aaa]" />
                  </div>
                  {showProofNote && (
                    <div className="relative text-xs text-[#555] bg-[#f5f5f5] border border-[rgba(0,0,0,0.1)] rounded p-3 mb-2 leading-relaxed pr-7">
                      A proof of bank account is a bank issued document (e.g. voided check, bank statement, bank letter or internet banking screenshot) and should contain the following information: bank name, bank account number and account holder name.
                      <button onClick={() => setShowProofNote(false)} className="absolute top-2 right-2 text-[#aaa] hover:text-[#555]"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                  <button className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg hover:opacity-90" style={{ backgroundColor: CYAN }}>
                    <Upload className="w-3.5 h-3.5" />Upload
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[rgba(0,0,0,0.08)] bg-[#fafbfc]">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-[#555] rounded-lg border border-[rgba(0,0,0,0.15)] hover:bg-[#f0f4f8] transition-colors">Cancel</button>
          <button
            disabled={!isValid}
            onClick={() => { onSave(form); onClose(); }}
            className="px-5 py-2 text-sm font-semibold text-white rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: CYAN }}
          >
            {isEdit ? "Save Changes" : "Save Bank Account"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Replace Bank Modal ──────────────────────────────────────────
function ReplaceBankModal({ bank, otherActive, onConfirm, onAddNew, onClose }: {
  bank: BankEntry;
  otherActive: BankEntry[];
  onConfirm: (replacementId: number) => void;
  onAddNew: () => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"select" | "confirm">("select");
  const [selected, setSelected] = useState<number | null>(null);
  const selectedBank = otherActive.find(b => b.id === selected) ?? null;

  function handleConfirm() {
    if (typeof selected === "number") {
      onConfirm(selected);
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.45)" }}>
      <div className="bg-white rounded-xl shadow-2xl overflow-hidden" style={{ width: "460px", maxWidth: "95vw", maxHeight: "92vh", display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(0,0,0,0.08)] flex-shrink-0">
          <div>
            <h2 className="text-sm font-bold text-[#1a2942]">Replace Bank Account</h2>
            <p className="text-[11px] text-[#888] mt-0.5">Choose what replaces this account</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#f0f4f8] transition-colors text-[#888]"><X className="w-4 h-4" /></button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 px-6 pt-4 pb-1 flex-shrink-0">
          {(["select", "confirm"] as const).map((s, i) => {
            const done = step === "confirm" && s === "select";
            const active = step === s;
            return (
              <div key={s} className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                    style={{ backgroundColor: done ? "#dcfce7" : active ? CYAN : "#f0f4f8", color: done ? "#16a34a" : active ? "white" : "#aaa" }}>
                    {done ? <Check className="w-3 h-3" /> : i + 1}
                  </div>
                  <span className="text-xs font-medium" style={{ color: active || done ? "#1a2942" : "#aaa" }}>
                    {s === "select" ? "Select replacement" : "Confirm"}
                  </span>
                </div>
                {i < 1 && <ArrowRight className="w-3 h-3 text-[#ccc]" />}
              </div>
            );
          })}
        </div>

        <div className="px-6 pb-5 pt-3 overflow-y-auto flex-1">

          {/* Step 1 — select */}
          {step === "select" && (
            <div className="flex flex-col gap-3">
              <div className="rounded-lg bg-[#fff8f0] border border-orange-200 px-4 py-3 flex items-center gap-3">
                <Landmark className="w-4 h-4 text-orange-400 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-xs font-semibold text-[#1a2942]">{bank.name}</div>
                  <div className="text-[11px] text-[#888]">{bank.account} · {bank.type}</div>
                </div>
                <span className="text-[10px] font-semibold text-orange-500 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">Being replaced</span>
              </div>
              <p className="text-xs text-[#666] mt-1">Choose an existing account or add a new one:</p>
              {otherActive.map(b => (
                <button key={b.id} onClick={() => setSelected(b.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 text-left transition-all"
                  style={{ borderColor: selected === b.id ? CYAN : "rgba(0,0,0,0.1)", backgroundColor: selected === b.id ? "rgba(28,171,226,0.04)" : "white" }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "rgba(28,171,226,0.1)" }}>
                    <Landmark className="w-3.5 h-3.5" style={{ color: CYAN }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-[#1a2942] flex items-center gap-2">{b.name}
                      {b.isDefault && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ backgroundColor: "rgba(28,171,226,0.12)", color: CYAN }}>Default</span>}
                    </div>
                    <div className="text-[11px] text-[#888] mt-0.5">{b.account} · {b.type} · {b.currency}</div>
                  </div>
                  {selected === b.id && <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: CYAN }} />}
                </button>
              ))}
              <button onClick={onAddNew}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 text-left transition-all"
                style={{ borderColor: "rgba(0,0,0,0.1)", borderStyle: "dashed" }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-[#f0f4f8]">
                  <Plus className="w-3.5 h-3.5 text-[#888]" />
                </div>
                <div className="flex-1">
                  <div className="text-xs font-semibold text-[#1a2942]">Add a new bank account</div>
                  <div className="text-[11px] text-[#888] mt-0.5">Enter new account details</div>
                </div>
              </button>
              <button disabled={selected === null}
                onClick={() => setStep("confirm")}
                className="mt-1 w-full py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
                style={{ backgroundColor: CYAN }}>
                Continue
              </button>
            </div>
          )}

          {/* Step 2 — confirm */}
          {step === "confirm" && (
            <div className="flex flex-col gap-4">
              <p className="text-xs text-[#666]">Please review the replacement before confirming.</p>
              <div className="rounded-lg border border-[rgba(0,0,0,0.08)] overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3 bg-[#fff8f0]">
                  <Landmark className="w-4 h-4 text-orange-400 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-orange-400 mb-0.5">Replacing</div>
                    <div className="text-xs font-semibold text-[#1a2942]">{bank.name}</div>
                    <div className="text-[11px] text-[#888]">{bank.account} · {bank.type}</div>
                  </div>
                </div>
                <div className="flex items-center justify-center py-2 border-t border-b border-[rgba(0,0,0,0.06)] bg-[#f8fafc]">
                  <ArrowRight className="w-3.5 h-3.5 text-[#ccc]" />
                </div>
                <div className="flex items-center gap-3 px-4 py-3" style={{ backgroundColor: "rgba(28,171,226,0.03)" }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "rgba(28,171,226,0.1)" }}>
                    <Landmark className="w-3.5 h-3.5" style={{ color: CYAN }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: CYAN }}>Replacing with</div>
                    <div className="text-xs font-semibold text-[#1a2942]">{selectedBank?.name}</div>
                    <div className="text-[11px] text-[#888]">{selectedBank?.account} · {selectedBank?.type}</div>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2 p-3 rounded-lg bg-[#f0f7fd] border border-[rgba(28,171,226,0.2)]">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: CYAN }} />
                <p className="text-[11px] text-[#555] leading-relaxed">Any pending invoices linked to the current account will be reassigned to the replacement account.</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep("select")} className="flex-1 py-2.5 rounded-lg text-sm font-medium text-[#555] border border-[rgba(0,0,0,0.15)] hover:bg-[#f0f4f8] transition-colors">Back</button>
                <button onClick={handleConfirm} className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90" style={{ backgroundColor: CYAN }}>Confirm Replacement</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Confirm Delete Modal ────────────────────────────────────────
function ConfirmDeleteModal({ bank, onConfirm, onClose }: {
  bank: BankEntry; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.45)" }}>
      <div className="bg-white rounded-xl shadow-2xl overflow-hidden" style={{ width: "400px", maxWidth: "95vw" }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(0,0,0,0.08)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-red-50">
              <AlertTriangle className="w-4 h-4 text-red-500" />
            </div>
            <h2 className="text-sm font-bold text-[#1a2942]">Remove Bank Account</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#f0f4f8] transition-colors text-[#888]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-5">
          <p className="text-sm text-[#444] leading-relaxed">
            Are you sure you want to remove <span className="font-semibold text-[#1a2942]">{bank.name}</span>?
          </p>
          <div className="mt-3 flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-100">
            <Landmark className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#1a2942]">{bank.name}</div>
              <div className="text-[11px] text-[#888]">{bank.account} · {bank.type} · {bank.currency}</div>
            </div>
          </div>
          <p className="text-xs text-[#888] mt-3 leading-relaxed">
            This account will be moved to the removed list. You can reinstate it later.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3 border-t border-[rgba(0,0,0,0.07)] bg-[#fafbfc]">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-[#555] rounded-lg border border-[rgba(0,0,0,0.15)] hover:bg-[#f0f4f8] transition-colors">
            Cancel
          </button>
          <button
            onClick={() => { onConfirm(); onClose(); }}
            className="px-4 py-2 text-sm font-semibold text-white rounded-lg bg-red-500 hover:bg-red-600 transition-colors"
          >
            Yes, Remove
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Kebab Menu ──────────────────────────────────────────────────
function KebabMenu({ onEdit, onReplace }: { onEdit?: () => void; onReplace?: () => void }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const recalc = useCallback(() => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + window.scrollY + 4, right: window.innerWidth - r.right });
  }, []);

  useEffect(() => {
    if (!open) return;
    recalc();
    const close = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open, recalc]);

  return (
    <>
      <button ref={btnRef} onClick={() => setOpen(o => !o)} className="p-1 rounded hover:bg-[#f0f4f8] transition-colors text-[#aaa]">
        <MoreVertical className="w-3.5 h-3.5" />
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          className="fixed bg-white rounded-lg border border-[rgba(0,0,0,0.1)] overflow-hidden"
          style={{ top: pos.top, right: pos.right, width: 140, zIndex: 9999, boxShadow: "0 4px 16px rgba(0,0,0,0.14)" }}
        >
          <button onClick={() => { setOpen(false); onEdit?.(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-[#333] hover:bg-[#f0f4f8] transition-colors">
            <Pencil className="w-3.5 h-3.5 text-[#888]" />Edit
          </button>
          <div className="border-t border-[rgba(0,0,0,0.06)]" />
          <button onClick={() => { setOpen(false); onReplace?.(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-[#333] hover:bg-[#f0f4f8] transition-colors">
            <RefreshCw className="w-3.5 h-3.5 text-[#888]" />Replace
          </button>
        </div>,
        document.body
      )}
    </>
  );
}

// ─── Bank Row ────────────────────────────────────────────────────
function BankRow({ bank, removed, pendingReinstatement, pendingVerification, canRemove = true, onView, onRemove, onReinstate, onEdit, onReplace }: {
  bank: BankEntry; removed?: boolean; pendingReinstatement?: boolean; pendingVerification?: boolean; canRemove?: boolean;
  onView?: () => void; onRemove?: () => void; onReinstate?: () => void;
  onEdit?: () => void; onReplace?: () => void;
}) {
  return (
    <tr className="border-t border-[rgba(0,0,0,0.06)] hover:bg-[#fafbfd] transition-colors">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <Landmark className="w-4 h-4 flex-shrink-0 text-[#aab]" />
          <span className="text-xs font-medium text-[#1a2942]">{bank.name}</span>
          {bank.isDefault && !removed && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(28,171,226,0.12)", color: CYAN }}>Default</span>
          )}
          {pendingReinstatement && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-200">Pending Reinstatement</span>
          )}
          {pendingVerification && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">Pending Verification</span>
          )}
        </div>
      </td>
      <td className="px-5 py-3 text-xs text-[#555] font-mono">{bank.account}</td>
      <td className="px-5 py-3 text-xs text-[#555] font-mono">{bank.key}</td>
      <td className="px-5 py-3 text-xs text-[#555]">{bank.type}</td>
      <td className="px-5 py-3 text-xs text-[#555]">{bank.currency}</td>
      <td className="px-5 py-3">
        <div className="flex items-center gap-2">
          {removed ? (
            <button onClick={onReinstate} className="text-xs font-semibold px-3 py-1 rounded-md border transition-colors hover:bg-[#f0f4f8]" style={{ borderColor: CYAN, color: CYAN }}>
              Reinstate
            </button>
          ) : (
            <button onClick={onView} className="p-1 rounded hover:bg-[#f0f4f8] transition-colors text-[#888]">
              <Eye className="w-3.5 h-3.5" />
            </button>
          )}
          {!removed && (
            <button
              onClick={canRemove ? onRemove : undefined}
              disabled={!canRemove}
              title={!canRemove ? "At least one active bank account is required" : "Remove account"}
              className="p-1 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed hover:enabled:bg-red-50 text-red-400 hover:enabled:text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {!removed && <KebabMenu onEdit={onEdit} onReplace={onReplace} />}
        </div>
      </td>
    </tr>
  );
}

// ─── App ─────────────────────────────────────────────────────────
let nextId = 10;

function generateCaseNumber(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `VC${num}`;
}

export default function App() {
  const [role, setRole] = useState<"vendor" | "hm">(() => { try { return localStorage.getItem("vendor-portal-role") === "hm" ? "hm" : "vendor"; } catch { return "vendor"; } });
  const [activeNav, setActiveNav] = useState(role === "hm" ? "hm-dashboard" : "dashboard");
  const [oppId, setOppId] = useState<string | null>(null);
  const [oppTab, setOppTab] = useState("tender");
  const vendor = useVendor();
  const inv = invCounts(vendor), du = duCounts(vendor), unread = unreadByKind(vendor);
  const hm = hmCounts(vendor);
  const isHM = role === "hm";
  const [entered, setEntered] = useState(false);
  const switchRole = (r: "vendor" | "hm") => { if (r === role) return; toast.dismiss(); try { localStorage.setItem("vendor-portal-role", r); } catch { /* ignore */ } setRole(r); setActiveNav(r === "hm" ? "hm-dashboard" : "dashboard"); setOppId(null); setOppTab(r === "hm" ? "all" : "tender"); };
  const badges: Record<string, number> = { "hm-ads": hm.toReview, applications: actionItems(vendor).filter(a => a.kind === "clarify" || a.kind === "draft").length, notifications: allUnread(vendor), invoices: inv.mine, dataupdates: du.suspended + du.rejected };
  // Counts shown beside sub-menu items. Orange means it needs you.
  const childCounts: Record<string, [number, boolean]> = {
    "invoices.mine": [inv.mine, true], "invoices.unicef": [inv.unicef, false], "invoices.closed": [inv.closed, false],
    "notifications.opportunities": [unread.opps, true], "notifications.invoices": [unread.invoices, true], "notifications.cases": [unread.cases, true],
    "dataupdates.open": [du.open, false], "dataupdates.completed": [du.completed, false], "dataupdates.rejected": [du.rejected, true], "dataupdates.suspended": [du.suspended, true],
  };
  function go(section: string, id?: string | null, tab?: string) {
    setActiveNav(section); setOppId(id ?? null); setOppTab(tab ?? "tender");
  }
  const [activeSubNav, setActiveSubNav] = useState("Banking");
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  // A sub-menu opens when you land on its section and closes when you leave; clicking the header toggles it.
  useEffect(() => { setOpenGroup(["profile", "contracts", "invoices", "notifications", "dataupdates"].includes(activeNav) ? activeNav : null); }, [activeNav]);
  const [banks, setBanks] = useState<BankEntry[]>(INITIAL_BANKS);

  const [showAddBank, setShowAddBank] = useState(false);
  const [editBank, setEditBank] = useState<BankEntry | null>(null);
  const [viewBank, setViewBank] = useState<BankEntry | null>(null);
  const [replaceBank, setReplaceBank] = useState<BankEntry | null>(null);
  const [deleteBank, setDeleteBank] = useState<BankEntry | null>(null);
  const [addNewForReplace, setAddNewForReplace] = useState<BankEntry | null>(null);

  const activeBanks = banks.filter(b => b.status === "active" || b.status === "pending_verification");
  const removedBanks = banks.filter(b => b.status === "removed" || b.status === "pending_reinstatement");
  const canAddBank = activeBanks.length < 2;

  const maskAcct = (a: string) => "XXXXXXX" + a.replace(/\D/g, "").slice(-4);
  const bankCase = (title: string, changes: { label: string; from: string; to: string }[]) => addDataUpdate({ title, area: "Banking", changes });

  function handleAddBank(data: FormData) {
    const newBank: BankEntry = {
      id: nextId++, name: data.bankName, account: data.bankAccount,
      key: data.routingNo || "—", type: data.accountType, currency: data.currency,
      isDefault: activeBanks.length === 0, status: "pending_verification",
      accountHolder: data.accountHolder, routingNo: data.routingNo,
      swiftCode: data.swiftCode, iban: data.iban, country: data.bankCountry,
    };
    setBanks(prev => [...prev, newBank]);
    const caseNumber = bankCase("Bank account added", [{ label: "Bank name", from: "—", to: data.bankName }, { label: "Account number", from: "—", to: maskAcct(data.bankAccount) }]);
    toast.success(`Your request to add a new bank account has been submitted. Case number: ${caseNumber}. This may take 2-3 business days for verification and approval.`);
  }

  function handleAddBankForReplace(data: FormData) {
    const newBank: BankEntry = {
      id: nextId++, name: data.bankName, account: data.bankAccount,
      key: data.routingNo || "—", type: data.accountType, currency: data.currency,
      isDefault: false, status: "pending_verification",
      accountHolder: data.accountHolder, routingNo: data.routingNo,
      swiftCode: data.swiftCode, iban: data.iban, country: data.bankCountry,
    };
    setBanks(prev => [...prev, newBank]);
    const caseNumber = bankCase("Bank account added", [{ label: "Bank name", from: "—", to: data.bankName }, { label: "Account number", from: "—", to: maskAcct(data.bankAccount) }]);
    toast.success(`Your request to add a new bank account has been submitted. Case number: ${caseNumber}. This may take 2-3 business days for verification and approval.`);
    setAddNewForReplace(null);
    setReplaceBank(newBank);
  }

  function handleEditBank(data: FormData) {
    if (!editBank) return;
    setBanks(prev => prev.map(b => b.id === editBank.id ? {
      ...b, name: data.bankName, account: data.bankAccount,
      key: data.routingNo || b.key, type: data.accountType, currency: data.currency,
      accountHolder: data.accountHolder, routingNo: data.routingNo,
      swiftCode: data.swiftCode, iban: data.iban, country: data.bankCountry,
    } : b));
    const caseNumber = bankCase("Bank account updated", [{ label: "Bank name", from: editBank.name, to: data.bankName }, { label: "Account number", from: editBank.account, to: maskAcct(data.bankAccount) }]);
    toast.success(`Your request to update bank account has been submitted. Case number: ${caseNumber}`);
  }

  function handleRemove(id: number) {
    const bank = banks.find(b => b.id === id);
    if (bank?.status === "removed") {
      setBanks(prev => prev.filter(b => b.id !== id));
    } else {
      setBanks(prev => prev.map(b => b.id === id ? { ...b, status: "removed", isDefault: false } : b));
      const caseNumber = bankCase("Bank account removed", [{ label: "Bank account", from: `${bank?.name} ${bank?.account}`, to: "Removed" }]);
      toast.success(`Your request to remove bank account has been submitted. Case number: ${caseNumber}`);
    }
  }

  function handleReinstate(id: number) {
    if (activeBanks.length >= 2) return;
    setBanks(prev => prev.map(b => b.id === id ? { ...b, status: "pending_reinstatement" as const } : b));
    const bank = banks.find(b => b.id === id);
    const caseNumber = bankCase("Bank account reinstated", [{ label: "Bank account", from: "Removed", to: `${bank?.name} ${bank?.account}` }]);
    toast.success(`Your request to reinstate bank account has been submitted. Case number: ${caseNumber}`);
  }

  function handleReplace(targetId: number, replacementId: number) {
    setBanks(prev => {
      // Move the replaced bank to removed
      let updated = prev.map(b =>
        b.id === targetId ? { ...b, status: "removed" as const, isDefault: false } : b
      );
      // If replacementId is a number the bank is already active — no status change needed
      return updated;
    });
    const from = banks.find(b => b.id === targetId), to = banks.find(b => b.id === replacementId);
    const caseNumber = bankCase("Bank details replacement", [{ label: "Bank account", from: `${from?.name} ${from?.account}`, to: `${to?.name} ${to?.account}` }]);
    toast.success(`Your request to replace bank account has been submitted. Case number: ${caseNumber}`);
  }

  return (
    <div className="flex flex-col h-screen bg-[#f0f4f8] overflow-hidden" style={{ fontFamily: "'Inter', sans-serif" }}>
      {!entered && <Landing onPick={r => { switchRole(r); setEntered(true); }} />}
      <Toaster position="top-right" richColors duration={Infinity} closeButton />

      {/* Modals */}
      {showAddBank && (
        <BankFormModal onSave={handleAddBank} onClose={() => setShowAddBank(false)} />
      )}
      {editBank && (
        <BankFormModal editBank={editBank} onSave={handleEditBank} onClose={() => setEditBank(null)} />
      )}
      {viewBank && <ViewBankModal bank={viewBank} onClose={() => setViewBank(null)} />}
      {deleteBank && (
        <ConfirmDeleteModal
          bank={deleteBank}
          onConfirm={() => handleRemove(deleteBank.id)}
          onClose={() => setDeleteBank(null)}
        />
      )}
      {replaceBank && (
        <ReplaceBankModal
          bank={replaceBank}
          otherActive={activeBanks.filter(b => b.id !== replaceBank.id)}
          onConfirm={(rid) => handleReplace(replaceBank.id, rid)}
          onAddNew={() => { setAddNewForReplace(replaceBank); setReplaceBank(null); }}
          onClose={() => setReplaceBank(null)}
        />
      )}
      {addNewForReplace && (
        <BankFormModal onSave={handleAddBankForReplace} onClose={() => { setAddNewForReplace(null); setReplaceBank(addNewForReplace); }} />
      )}

      {/* ── Top Navbar ── */}
      <div className="flex-shrink-0 z-30" style={{ height: "48px" }}>
        <HeaderInfo.Provider value={isHM ? HM_INFO : VENDOR_INFO}><ImportedHeader /></HeaderInfo.Provider>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Sidebar ── */}
        <aside className="flex-shrink-0 bg-white border-r border-[rgba(0,0,0,0.08)] flex flex-col overflow-y-auto no-scrollbar" style={{ width: "252px", boxShadow: "1px 0 4px rgba(0,0,0,0.04)" }}>
          <div className="mx-3 mt-3 p-1 rounded-xl bg-[#eef3f8] grid grid-cols-2 gap-1" role="group" aria-label="Switch role">
            {([["vendor", "Vendor"], ["hm", "Hiring Manager"]] as const).map(([r, l]) => (
              <button key={r} onClick={() => switchRole(r)} aria-pressed={role === r} className="text-xs rounded-lg py-1.5 transition-colors" style={{ backgroundColor: role === r ? "#fff" : "transparent", color: role === r ? "#0b5878" : "#5c7490", fontWeight: role === r ? 700 : 500, boxShadow: role === r ? "0 1px 3px rgba(0,0,0,0.1)" : undefined }}>{l}</button>))}
          </div>
          <nav className="flex-1 py-3">
            {(isHM ? hmNav : navItems).map(item => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              const hasChildren = !!item.children;
              const isExpanded = hasChildren && openGroup === item.id;
              return (
                <div key={item.id}>
                  {item.id === "profile" && <div className="my-2 mx-6 border-t border-[rgba(0,0,0,0.08)]" />}
                  <button onClick={() => { if (hasChildren && isActive) setOpenGroup(g => (g === item.id ? null : item.id)); else go(item.id); }}
                    className="mx-3 w-[calc(100%-1.5rem)] rounded-xl flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors text-sm hover:bg-[#f1f7fb]"
                    style={{ color: isActive ? "#0b5878" : "#3a4a5c", fontWeight: isActive ? 600 : 500, backgroundColor: isActive ? "#e1f0fa" : undefined }}>
                    <Icon className="w-[18px] h-[18px] flex-shrink-0" style={{ color: isActive ? CYAN : "#6b7c8e" }} />
                    <span className="flex-1 whitespace-nowrap">{item.label}</span>
                    {badges[item.id] > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white grid place-items-center" style={{ backgroundColor: "#e87a1e" }} aria-label={`${badges[item.id]} need attention`}>{badges[item.id]}</span>}
                    {hasChildren && <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200" style={{ color: "#aaa", transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)" }} />}
                  </button>
                  {hasChildren && isExpanded && (
                    <ul className="pb-1 pt-0.5">
                      {item.children!.map(child => {
                        const isChildActive = child.live && (item.id === "contracts" ? (oppTab === "expired" ? "expired" : "active") === child.key : item.id === "profile" ? activeSubNav === child.key : oppTab === child.key);
                        const cc = childCounts[`${item.id}.${child.key}`];
                        return child.live ? (
                          <li key={child.key}>
                            <button onClick={() => { if (item.id !== "profile") go(item.id, null, child.key); else { setActiveNav(item.id); setActiveSubNav(child.key); } }}
                              className="mx-3 w-[calc(100%-1.5rem)] text-left text-[13px] rounded-lg pl-[2.9rem] pr-3 py-2 transition-colors hover:bg-[#f1f7fb] flex items-center gap-2"
                              style={{ color: isChildActive ? "#0b5878" : "#3a4a5c", fontWeight: isChildActive ? 600 : 500, backgroundColor: isChildActive ? "#e1f0fa" : undefined }}>
                              <span className="flex-1">{child.label}</span>
                              {cc && cc[0] > 0 && <span className={`min-w-[20px] h-[18px] px-1.5 rounded-full text-[10px] font-bold grid place-items-center ${cc[1] ? "bg-[#e87a1e] text-white" : "bg-[#e3ebf2] text-[#4a5e72]"}`} aria-label={`${cc[0]} items`}>{cc[0]}</span>}
                            </button>
                          </li>
                        ) : (
                          <li key={child.key} className="mx-3 text-[13px] pl-[2.9rem] pr-3 py-2 text-[#8a97a6] cursor-default select-none">{child.label}</li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* ── Main ── */}
        {isHM || activeNav !== "profile" ? (
          <main className="flex-1 overflow-y-auto no-scrollbar" style={{ background: "linear-gradient(180deg,#e6f2fa 0,#f3f8fc 340px,#f5f9fd 100%)" }}>
            {isHM ? <HMModule section={activeNav} id={oppId} tab={oppTab} go={go} /> : <VendorModule section={activeNav} oppId={oppId} tab={oppTab} go={go} />}
          </main>
        ) : (
        <main className="flex-1 overflow-y-auto no-scrollbar">
          <div className="px-8 py-6 bg-white border-b border-[rgba(0,0,0,0.08)] flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-lg font-bold text-[#1a2942]">{activeSubNav}</h1>
              <p className="text-xs text-[#888] mt-0.5">{PROFILE_SUB[activeSubNav]}</p>
            </div>
            <div id="profile-actions" className="flex items-center gap-2" />
          </div>

          <div className="p-6">
            {activeSubNav !== "Banking" ? <ProfileSection name={activeSubNav} /> : (
            <div className="bg-white rounded-xl border border-[rgba(0,0,0,0.08)] overflow-hidden" style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>

              <HeaderAction>
                <button
                  disabled={!canAddBank}
                  onClick={() => setShowAddBank(true)}
                  title={!canAddBank ? "Maximum 2 active accounts allowed" : ""}
                  className="flex items-center gap-1.5 text-sm font-semibold text-white px-4 py-2 rounded-lg transition-opacity disabled:opacity-40 disabled:cursor-not-allowed hover:enabled:opacity-90"
                  style={{ backgroundColor: CYAN }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Bank Account
                </button>
              </HeaderAction>

              {/* Active Accounts */}
              <div className="px-5 pt-4 pb-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#1a2942]">Active Accounts ({activeBanks.length})</span>
                  {!canAddBank && <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">Max 2 reached — Add disabled</span>}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#f8fafc]">
                      {COL_HEADERS.map(col => <th key={col} className="text-left px-5 py-2.5 text-[11px] font-semibold text-[#999] whitespace-nowrap">{col}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {activeBanks.length === 0 ? (
                      <tr><td colSpan={6} className="px-5 py-6 text-center text-xs text-[#aaa]">No active bank accounts. Add one to receive payments.</td></tr>
                    ) : (
                      activeBanks.map(b => (
                        <BankRow key={b.id} bank={b}
                          canRemove={activeBanks.length > 1}
                          pendingVerification={b.status === "pending_verification"}
                          onView={() => setViewBank(b)}
                          onRemove={() => setDeleteBank(b)}
                          onEdit={() => setEditBank(b)}
                          onReplace={() => setReplaceBank(b)}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Removed Accounts */}
              {removedBanks.length > 0 && (
                <>
                  <div className="px-5 pt-5 pb-1">
                    <span className="text-xs font-semibold text-[#1a2942]">Removed Accounts ({removedBanks.length})</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-[#f8fafc]">
                          {COL_HEADERS.map(col => <th key={col} className="text-left px-5 py-2.5 text-[11px] font-semibold text-[#999] whitespace-nowrap">{col}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {removedBanks.map(b => (
                          <BankRow key={b.id} bank={b} removed={b.status === "removed"} pendingReinstatement={b.status === "pending_reinstatement"}
                            onRemove={() => setDeleteBank(b)}
                            onReinstate={() => handleReinstate(b.id)}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

            </div>
            )}
          </div>
        </main>
        )}
      </div>
    </div>
  );
}
