import type { ReactNode } from "react";

const LIVE_SCORING_CSS = `
/* Dark cards & headers -> White text */
[data-rcb-ls] header h1, [data-rcb-ls] header h2, [data-rcb-ls] header p,
[data-rcb-ls] [class*="from-"] h1, [data-rcb-ls] [class*="from-"] h2, [data-rcb-ls] [class*="from-"] h3,
[data-rcb-ls] [class*="bg-slate-9"] h1, [data-rcb-ls] [class*="bg-slate-9"] h2, [data-rcb-ls] [class*="bg-slate-9"] h3,
[data-rcb-ls] [class*="bg-slate-8"] h1, [data-rcb-ls] [class*="bg-slate-8"] h2, [data-rcb-ls] [class*="bg-slate-8"] h3,
[data-rcb-ls] [class*="bg-[#0"] h1, [data-rcb-ls] [class*="bg-[#0"] h2, [data-rcb-ls] [class*="bg-[#0"] h3,
[data-rcb-ls] [class*="bg-slate-9"] [class*="text-4xl"], [data-rcb-ls] [class*="bg-slate-9"] [class*="text-3xl"], [data-rcb-ls] [class*="bg-slate-9"] [class*="text-2xl"],
[data-rcb-ls] [class*="bg-[#0"] [class*="text-4xl"], [data-rcb-ls] [class*="bg-[#0"] [class*="text-3xl"] {
  color: #ffffff !important;
}

/* White card -> Dark sharp text */
[data-rcb-ls] [class*="bg-white"] h1,
[data-rcb-ls] [class*="bg-white"] h2,
[data-rcb-ls] [class*="bg-white"] h3,
[data-rcb-ls] [class*="bg-white"] h4,
[data-rcb-ls] [class*="bg-white"] p,
[data-rcb-ls] [class*="bg-white"] label {
  color: #0f172a !important;
}

/* White card ke andar sabhi light buttons (Toss Update, Drinks Break etc.) -> Dark Green text */
[data-rcb-ls] [class*="bg-white"] button,
[data-rcb-ls] [class*="bg-white"] button * {
  color: #065f46 !important;
  font-weight: 700 !important;
}

/* Solid dark/colored buttons (AI Ball Commentary, View Live, Post, Save POTM) -> White text */
[data-rcb-ls] [class*="bg-white"] button[class*="bg-[#00"],
[data-rcb-ls] [class*="bg-white"] button[class*="bg-[#00"] *,
[data-rcb-ls] [class*="bg-white"] button[class*="bg-emerald-600"],
[data-rcb-ls] [class*="bg-white"] button[class*="bg-emerald-600"] *,
[data-rcb-ls] [class*="bg-white"] button[class*="bg-emerald-700"],
[data-rcb-ls] [class*="bg-white"] button[class*="bg-emerald-700"] *,
[data-rcb-ls] [class*="bg-white"] button[class*="bg-teal-600"],
[data-rcb-ls] [class*="bg-white"] button[class*="bg-teal-600"] *,
[data-rcb-ls] [class*="bg-white"] button[class*="bg-green-600"],
[data-rcb-ls] [class*="bg-white"] button[class*="bg-green-600"] *,
[data-rcb-ls] [class*="bg-white"] button[class*="bg-orange-"],
[data-rcb-ls] [class*="bg-white"] button[class*="bg-orange-"] *,
[data-rcb-ls] [class*="bg-white"] a[class*="bg-[#00"],
[data-rcb-ls] [class*="bg-white"] a[class*="bg-emerald-600"],
[data-rcb-ls] [class*="bg-white"] a[class*="bg-teal-600"] {
  color: #ffffff !important;
}

/* Inputs & Selects */
[data-rcb-ls] input, [data-rcb-ls] select, [data-rcb-ls] textarea {
  background-color: #ffffff !important;
  color: #0f172a !important;
  font-weight: 700 !important;
}
[data-rcb-ls] input::placeholder {
  color: #64748b !important;
}


html body [data-rcb-ls] button[data-instant="1"] {
  background-color: #007a5e !important;
  color: #ffffff !important;
  border: 2px solid #005a45 !important;
  font-weight: 800 !important;
  opacity: 1 !important;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15) !important;
}
html body [data-rcb-ls] button[data-instant="1"] * {
  color: #ffffff !important;
  background-color: transparent !important;
  border: none !important;
  font-weight: 800 !important;
}
`;

export default function LiveScoringLayout({ children }: { children: ReactNode }) {
  return (
    <div data-rcb-ls="1">
      <style dangerouslySetInnerHTML={{ __html: LIVE_SCORING_CSS }} />
      {children}
    </div>
  );
}
