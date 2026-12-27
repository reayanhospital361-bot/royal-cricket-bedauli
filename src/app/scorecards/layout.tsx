import type { ReactNode } from "react";

const SCORECARD_CSS = `
[data-rcb-sc] { background-color: #f2f5f7 !important; }
[data-rcb-sc] header h1, [data-rcb-sc] header h2, [data-rcb-sc] header p,
[data-rcb-sc] [class*="from-"] h1, [data-rcb-sc] [class*="from-"] h2, [data-rcb-sc] [class*="from-"] h3,
[data-rcb-sc] [class*="bg-slate-9"] h1, [data-rcb-sc] [class*="bg-slate-9"] h2, [data-rcb-sc] [class*="bg-slate-9"] h3, [data-rcb-sc] [class*="bg-slate-9"] h4,
[data-rcb-sc] [class*="bg-slate-8"] h1, [data-rcb-sc] [class*="bg-slate-8"] h2, [data-rcb-sc] [class*="bg-slate-8"] h3,
[data-rcb-sc] [class*="bg-[#0"] h1, [data-rcb-sc] [class*="bg-[#0"] h2, [data-rcb-sc] [class*="bg-[#0"] h3,
[data-rcb-sc] [class*="bg-[#1"] h1, [data-rcb-sc] [class*="bg-[#1"] h2, [data-rcb-sc] [class*="bg-[#1"] h3,
[data-rcb-sc] [class*="bg-emerald"] h1, [data-rcb-sc] [class*="bg-emerald"] h2, [data-rcb-sc] [class*="bg-emerald"] h3,
[data-rcb-sc] [class*="bg-teal"] h1, [data-rcb-sc] [class*="bg-teal"] h2, [data-rcb-sc] [class*="bg-teal"] h3,
[data-rcb-sc] [class*="bg-green"] h1, [data-rcb-sc] [class*="bg-green"] h2, [data-rcb-sc] [class*="bg-green"] h3 {
  color: #ffffff !important;
}
[data-rcb-sc] [class*="bg-slate-9"] strong, [data-rcb-sc] [class*="bg-slate-9"] b,
[data-rcb-sc] [class*="bg-slate-8"] strong, [data-rcb-sc] [class*="bg-slate-8"] b,
[data-rcb-sc] [class*="bg-[#0"] strong, [data-rcb-sc] [class*="bg-[#1"] strong {
  color: #fef08a !important;
}
[data-rcb-sc] [class*="bg-slate-9"] [class*="text-2xl"], [data-rcb-sc] [class*="bg-slate-9"] [class*="text-xl"], [data-rcb-sc] [class*="bg-slate-9"] [class*="text-lg"],
[data-rcb-sc] [class*="bg-slate-8"] [class*="text-2xl"], [data-rcb-sc] [class*="bg-slate-8"] [class*="text-xl"], [data-rcb-sc] [class*="bg-slate-8"] [class*="text-lg"],
[data-rcb-sc] [class*="bg-[#0"] [class*="text-2xl"], [data-rcb-sc] [class*="bg-[#0"] [class*="text-xl"], [data-rcb-sc] [class*="bg-[#1"] [class*="text-xl"] {
  color: #ffffff !important;
}
[data-rcb-sc] button[class*="bg-emerald"], [data-rcb-sc] button[class*="bg-[#00"] {
  color: #ffffff !important;
}
[data-rcb-sc] button[class*="bg-yellow"], [data-rcb-sc] button[class*="bg-amber"] {
  color: #0f172a !important;
}
[data-rcb-sc] thead tr, [data-rcb-sc] thead th {
  background-color: #0b2a5b !important;
  color: #ffffff !important;
  font-weight: 800 !important;
}
[data-rcb-sc] tbody td {
  color: #0f172a !important;
  font-weight: 600 !important;
}
[data-rcb-sc] tbody td [class*="text-xs"], [data-rcb-sc] tbody td [class*="text-[11px]"] {
  color: #475569 !important;
  font-weight: 500 !important;
}
[data-rcb-sc] select {
  background-color: #ffffff !important;
  color: #0f172a !important;
  font-weight: 700 !important;
}
`;

export default function ScorecardsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-rcb-sc="1">
      <style dangerouslySetInnerHTML={{ __html: SCORECARD_CSS }} />
      {children}
    </div>
  );
}
