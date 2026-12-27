import type { ReactNode } from "react";

const LIVE_SCORE_CSS = `
/* Clean Cricbuzz White Background */
[data-rcb-live] {
  background-color: #ffffff !important;
}

/* Cricbuzz Light Grey Table Headers (Batter R B 4s 6s SR / Bowler O M R W) */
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
  padding: 8px 10px !important;
  border-bottom: 1px solid #cbd5e1 !important;
}
[data-rcb-live] thead th * {
  color: #334155 !important;
}

/* Flat Cricbuzz Rows */
[data-rcb-live] tbody tr {
  background-color: #ffffff !important;
  border-bottom: 1px solid #e2e8f0 !important;
}
[data-rcb-live] tbody td {
  color: #1e293b !important;
  font-size: 13px !important;
  padding: 9px 10px !important;
}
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
