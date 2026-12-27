export type ScheduleInput = {
  date?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
};

export function formatTournamentSchedule(t?: ScheduleInput): string {
  if (!t) return "Schedule TBA";
  const start = (t.startDate || t.date || "").trim();
  const end = (t.endDate || "").trim();
  const tStart = (t.startTime || "").trim();
  const tEnd = (t.endTime || "").trim();

  if (!start && !end) return "Schedule TBA";

  const datePart = end && end !== start ? `${start} -> ${end}` : start;
  const timePart =
    tStart && tEnd ? `${tStart} - ${tEnd}` : tStart || tEnd || "";

  return timePart ? `${datePart} · ${timePart}` : datePart;
}
