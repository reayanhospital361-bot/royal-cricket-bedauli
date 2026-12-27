import type { ReactNode } from "react";

const LIVE_SCORING_CSS = `
[data-rcb-ls] header h1, [data-rcb-ls] header h2, [data-rcb-ls] header p,
[data-rcb-ls] [class*="from-"] h1, [data-rcb-ls] [class*="from-"] h2, [data-rcb-ls] [class*="from-"] h3, [data-rcb-ls] [class*="from-"] p,
[data-rcb-ls] [class*="bg-slate-9"] h1, [data-rcb-ls] [class*="bg-slate-9"] h2, [data-rcb-ls] [class*="bg-slate-9"] h3, [data-rcb-ls] [class*="bg-slate-9"] h4,
[data-rcb-ls] [class*="bg-slate-8"] h1, [data-rcb-ls] [class*="bg-slate-8"] h2, [data-rcb-ls] [class*="bg-slate-8"] h3,
[data-rcb-ls] [class*="bg-[#0"] h1, [data-rcb-ls] [class*="bg-[#0"] h2, [data-rcb-ls] [class*="bg-[#0"] h3,
[data-rcb-ls] [class*="bg-[#1"] h1, [data-rcb-ls] [class*="bg-[#1"] h2, [data-rcb-ls] [class*="bg-[#1"] h3 {
  color: #ffffff !important;
}
[data-rcb-ls] [class*="bg-slate-9"] [class*="text-4xl"], [data-rcb-ls] [class*="bg-slate-9"] [class*="text-3xl"], [data-rcb-ls] [class*="bg-slate-9"] [class*="text-2xl"],
[data-rcb-ls] [class*="bg-slate-8"] [class*="text-4xl"], [data-rcb-ls] [class*="bg-slate-8"] [class*="text-3xl"], [data-rcb-ls] [class*="bg-slate-8"] [class*="text-2xl"],
[data-rcb-ls] [class*="bg-[#0"] [class*="text-4xl"], [data-rcb-ls] [class*="bg-[#0"] [class*="text-3xl"], [data-rcb-ls] [class*="bg-[#1"] [class*="text-3xl"] {
  color: #ffffff !important;
}
[data-rcb-ls] [class*="bg-emerald-500"], [data-rcb-ls] [class*="bg-emerald-600"], [data-rcb-ls] [class*="bg-emerald-700"],
[data-rcb-ls] [class*="bg-green-500"], [data-rcb-ls] [class*="bg-green-600"], [data-rcb-ls] [class*="bg-green-700"],
[data-rcb-ls] [class*="bg-teal-500"], [data-rcb-ls] [class*="bg-teal-600"], [data-rcb-ls] [class*="bg-teal-700"],
[data-rcb-ls] [class*="bg-blue-500"], [data-rcb-ls] [class*="bg-blue-600"], [data-rcb-ls] [class*="bg-blue-700"],
[data-rcb-ls] [class*="bg-red-500"], [data-rcb-ls] [class*="bg-red-600"], [data-rcb-ls] [class*="bg-[#00"] {
  color: #ffffff !important;
}
[data-rcb-ls] [class*="bg-emerald-50"], [data-rcb-ls] [class*="bg-emerald-100"],
[data-rcb-ls] [class*="bg-green-50"], [data-rcb-ls] [class*="bg-green-100"],
[data-rcb-ls] [class*="bg-teal-50"], [data-rcb-ls] [class*="bg-teal-100"] {
  color: #065f46 !important;
  font-weight: 700 !important;
}
[data-rcb-ls] [class*="bg-white"] h1, [data-rcb-ls] [class*="bg-white"] h2, [data-rcb-ls] [class*="bg-white"] h3, [data-rcb-ls] [class*="bg-white"] h4 {
  color: #0f172a !important;
}
[data-rcb-ls] [class*="bg-yellow-"], [data-rcb-ls] [class*="bg-amber-"] {
  color: #0f172a !important;
}
[data-rcb-ls] input, [data-rcb-ls] select, [data-rcb-ls] textarea {
  background-color: #ffffff !important;
  color: #0f172a !important;
  font-weight: 700 !important;
}
[data-rcb-ls] input::placeholder {
  color: #64748b !important;
}
[data-rcb-ls] button[class*="bg-slate-8"], [data-rcb-ls] button[class*="bg-slate-9"], [data-rcb-ls] button[class*="bg-[#0"], [data-rcb-ls] button[class*="bg-[#1"] {
  color: #ffffff !important;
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
