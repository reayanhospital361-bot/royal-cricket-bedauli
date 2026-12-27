import type { ReactNode } from "react";

const LIVE_SCORE_CSS = `
/* Clean Cricbuzz White Background + Bottom Space for Floating Buttons */
[data-rcb-live] {
  background-color: #ffffff !important;
  padding-bottom: 120px !important;
}

/* Cricbuzz Light Grey Table Headers */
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
  text-align: right !important;
}
[data-rcb-live] thead th:first-child {
  text-align: left !important;
}
[data-rcb-live] thead th * {
  color: #334155 !important;
}

/* Flat Cricbuzz Rows & Clean Number Alignment */
[data-rcb-live] tbody tr {
  background-color: #ffffff !important;
  border-bottom: 1px solid #e2e8f0 !important;
}
[data-rcb-live] tbody td {
  color: #1e293b !important;
  font-size: 13px !important;
  padding: 9px 10px !important;
  text-align: right !important;
  font-weight: 500 !important;
}

/* First column: Batter/Bowler Name in Cricbuzz Blue, Dismissal in Muted Grey */
[data-rcb-live] tbody td:first-child {
  text-align: left !important;
  color: #1d4ed8 !important;
  font-weight: 600 !important;
}
[data-rcb-live] tbody td:first-child > :first-child {
  color: #1d4ed8 !important;
  font-weight: 600 !important;
  font-size: 13px !important;
}
[data-rcb-live] tbody td:first-child > :not(:first-child) {
  color: #64748b !important;
  font-weight: 400 !important;
  font-size: 11px !important;
}

/* Batting Runs (2nd col) Bold only when NOT a decimal overs value */
[data-rcb-live] table:first-of-type tbody td:nth-child(2) {
  color: #0f172a !important;
  font-weight: 800 !important;
}
/* Bowling Wickets (5th col) Bold */
[data-rcb-live] table:last-of-type tbody td:nth-child(5) {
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
