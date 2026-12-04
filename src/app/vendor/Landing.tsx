import { ArrowRight, Briefcase, ClipboardCheck } from "lucide-react";

const CARDS = [
  { role: "vendor" as const, icon: Briefcase, title: "I'm a Vendor", text: "Find opportunities, apply with documents and track your responses, contracts and invoices.", cta: "Explore as Vendor" },
  { role: "hm" as const, icon: ClipboardCheck, title: "I'm a Hiring Manager", text: "Publish advertisements, review every vendor response, score and award the contract.", cta: "Explore as Hiring Manager" },
];

export default function Landing({ onPick }: { onPick: (r: "vendor" | "hm") => void }) {
  return (
    <div className="fixed inset-0 z-[100] overflow-auto flex items-center justify-center p-6" style={{ background: "linear-gradient(135deg,#0b5878 0%,#1cabe2 55%,#7fd3f2 100%)", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @keyframes lp-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
        @keyframes lp-float{0%,100%{transform:translate(0,0)}50%{transform:translate(18px,-22px)}}
        .lp-up{opacity:0;animation:lp-up .7s cubic-bezier(.2,.7,.2,1) forwards}
        .lp-card{transition:transform .25s ease,box-shadow .25s ease}
        .lp-card:hover,.lp-card:focus-visible{transform:translateY(-6px);box-shadow:0 22px 50px rgba(5,40,60,.35)}
        .lp-card:hover .lp-arrow{transform:translateX(5px)}
        .lp-arrow{transition:transform .25s ease}
        @media (prefers-reduced-motion:reduce){.lp-up{animation:none;opacity:1}.lp-blob{animation:none!important}.lp-card{transition:none}}
      `}</style>
      <span className="lp-blob absolute -top-24 -left-20 w-80 h-80 rounded-full bg-white/10" style={{ animation: "lp-float 9s ease-in-out infinite" }} aria-hidden />
      <span className="lp-blob absolute -bottom-28 -right-16 w-96 h-96 rounded-full bg-white/10" style={{ animation: "lp-float 12s ease-in-out infinite reverse" }} aria-hidden />
      <main className="relative w-full max-w-3xl text-center">
        <h1 className="lp-up text-3xl sm:text-4xl font-bold text-white">Vendor Management Portal</h1>
        <p className="lp-up text-white/85 mt-2 mb-9 text-sm sm:text-base" style={{ animationDelay: ".1s" }}>Choose how you want to explore the prototype</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-left">
          {CARDS.map((c, i) => (
            <button key={c.role} onClick={() => onPick(c.role)} className="lp-card lp-up text-left items-start bg-white rounded-2xl p-7 flex flex-col gap-3 outline-none focus-visible:ring-4 focus-visible:ring-white/60" style={{ animationDelay: `${0.25 + i * 0.15}s`, boxShadow: "0 10px 30px rgba(5,40,60,.25)" }}>
              <span className="w-12 h-12 rounded-xl grid place-items-center" style={{ backgroundColor: "#e1f0fa" }}><c.icon className="w-6 h-6" style={{ color: "#0b6d96" }} aria-hidden /></span>
              <span className="text-lg font-bold text-[#1a2942]">{c.title}</span>
              <span className="text-sm text-[#555] leading-relaxed flex-1">{c.text}</span>
              <span className="text-sm font-semibold flex items-center gap-2 mt-1" style={{ color: "#0b6d96" }}>{c.cta}<ArrowRight className="w-4 h-4 lp-arrow" aria-hidden /></span>
            </button>))}
        </div>
        <p className="lp-up text-white/70 text-xs mt-8" style={{ animationDelay: ".6s" }}>You can switch between the two anytime from the sidebar.</p>
      </main>
    </div>
  );
}
