import type { ReactNode } from "react";

const LIVE_SCORE_CSS = `
/* 1. Full-width Edge-to-Edge Flat Cricbuzz Canvas */
[data-rcb-live],
[data-rcb-live] main {
  background-color: #ffffff !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  max-width: 100% !important;
}

/* Remove card padding, rounded boxes & shadows on content wrappers */
[data-rcb-live] main > div,
[data-rcb-live] section,
[data-rcb-live] [class*="rounded-2xl"],
[data-rcb-live] [class*="rounded-xl"] {
  border-radius: 0 !important;
  box-shadow: none !important;
  border-left: 0 !important;
  border-right: 0 !important;
}

[data-rcb-live] [class*="px-3"],
[data-rcb-live] [class*="px-4"],
[data-rcb-live] [class*="p-4"],
[data-rcb-live] [class*="p-3"] {
  padding-left: 0 !important;
  padding-right: 0 !important;
}

/* Keep clean inner padding only for headers, status text & compact bars */
[data-rcb-live] header,
[data-rcb-live] nav {
  padding-left: 12px !important;
  padding-right: 12px !important;
}

/* 2. Compact Left-Aligned Innings Pills (Cricbuzz style) */
[data-rcb-live] button[class*="bg-[#00"],
[data-rcb-live] button[class*="bg-emerald-"],
[data-rcb-live] button[class*="bg-teal-"],
[data-rcb-live] button[class*="bg-green-"] {
  background-color: #009270 !important;
  color: #ffffff !important;
  border-radius: 9999px !important;
  font-weight: 700 !important;
  font-size: 12px !important;
  padding: 6px 14px !important;
}
[data-rcb-live] button[class*="bg-[#00"] *,
[data-rcb-live] button[class*="bg-emerald-"] *,
[data-rcb-live] button[class*="bg-teal-"] *,
[data-rcb-live] button[class*="bg-green-"] * {
  color: #ffffff !important;
}

[data-rcb-live] button[class*="bg-white"],
[data-rcb-live] button[class*="bg-slate-1"] {
  background-color: #e2e8f0 !important;
  color: #1e293b !important;
  border-radius: 9999px !important;
  font-weight: 700 !important;
  font-size: 12px !important;
  padding: 6px 14px !important;
}

/* 3. Edge-to-Edge Cricbuzz Tables */
[data-rcb-live] table {
  border-collapse: collapse !important;
  width: 100% !important;
  background-color: #ffffff !important;
  margin: 0 !important;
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

/* Flat Dense Cricbuzz Rows */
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
