import type { ReactNode } from "react";

const LIVE_SCORE_CSS = `
/* Cricbuzz clean white background & typography */
[data-rcb-live] {
  background-color: #ffffff !important;
}

/* Active Innings Pill (Cricbuzz Green #009270 + White text) */
[data-rcb-live] button[class*="bg-[#00"],
[data-rcb-live] button[class*="bg-emerald-"],
[data-rcb-live] button[class*="bg-teal-"],
[data-rcb-live] button[class*="bg-green-"] {
  background-color: #009270 !important;
  color: #ffffff !important;
  border-radius: 9999px !important;
  font-weight: 700 !important;
}
[data-rcb-live] button[class*="bg-[#00"] *,
[data-rcb-live] button[class*="bg-emerald-"] *,
[data-rcb-live] button[class*="bg-teal-"] *,
[data-rcb-live] button[class*="bg-green-"] * {
  color: #ffffff !important;
}

/* Inactive Innings Pill (Cricbuzz Light Grey) */
[data-rcb-live] button[class*="bg-white"],
[data-rcb-live] button[class*="bg-slate-1"] {
  background-color: #e2e8f0 !important;
  color: #1e293b !important;
  border-radius: 9999px !important;
  font-weight: 700 !important;
}

/* Cricbuzz Light Grey Table Headers (Batter R B 4s 6s / Bowler O M R W) */
[data-rcb-live] table {
  border-collapse: collapse !important;
  width: 100% !important;
  background-color: #ffffff !important;
}
[data-rcb-live] thead,
[data-rcb-live] thead tr,
[data-rcb-live] thead th {
  background: #eceff1 !important;
  background-color: #eceff1 !important;
  color: #334155 !important;
  font-size: 12px !important;
  font-weight: 700 !important;
  border-bottom: 1px solid #cbd5e1 !important;
}
[data-rcb-live] thead th * {
  color: #334155 !important;
}

/* Flat Cricbuzz Rows */
[data-rcb-live] tbody tr {
  background-color: #ffffff !important;
  border-bottom: 1px solid #f1f5f9 !important;
}
[data-rcb-live] tbody td {
  color: #1e293b !important;
  font-size: 13px !important;
}
/* First column: Player Name in Cricbuzz Blue */
[data-rcb-live] tbody td:first-child {
  color: #1d4ed8 !important;
  font-weight: 600 !important;
}
[data-rcb-live] tbody td:first-child div,
[data-rcb-live] tbody td:first-child span,
[data-rcb-live] tbody td:first-child p {
  color: #64748b !important;
  font-weight: 400 !important;
  font-size: 11px !important;
}
/* Runs / Wickets Bold */
[data-rcb-live] tbody td:nth-child(2) {
  color: #0f172a !important;
  font-weight: 800 !important;
}
`;

export default function LiveScoreLayout({ children }: { children: ReactNode }) {
  return (
    <div data-rcb-live="1">
      <style dangerouslySetInnerHTML={{ __html: LIVE_SCORE_CSS }} />
      {children}
    </div>
  );
}
