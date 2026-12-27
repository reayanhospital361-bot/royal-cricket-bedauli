"use client";

import Link from "next/link";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";

export type MatchCardData = {
  id: string;
  title?: string;
  tournamentName?: string;
  teamA: string;
  teamB: string;
  teamALogo?: string;
  teamBLogo?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
  pointsHref?: string;
  scheduleHref?: string;
};

function formatTime12h(time24?: string): string {
  if (!time24) return "";
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  if (Number.isNaN(h)) return time24;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr || "00"} ${suffix}`;
}

function getDayLabel(startDate?: string, fallbackDate?: string): string {
  const raw = (startDate || fallbackDate || "").trim();
  if (!raw) return "";
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const tomorrow = new Date(today.getTime() + 86400000).toISOString().slice(0, 10);
  if (raw === todayStr) return "Today";
  if (raw === tomorrow) return "Tomorrow";
  return raw;
}

export default function MatchScheduleCard({ match }: { match: MatchCardData }) {
  const dayText = getDayLabel(match.startDate, match.date);
  const timeText = formatTime12h(match.startTime);
  const scheduleLine =
    dayText && timeText
      ? `${dayText} • ${timeText}`
      : dayText || timeText || formatTournamentSchedule(match);

  const headerLine = [match.title, match.tournamentName].filter(Boolean).join(" • ");

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm">
      <div className="space-y-3 p-4">
        <div className="truncate text-xs font-medium text-slate-500">
          {headerLine || "Royal Cricket Bedauli"}
        </div>

        <div className="flex items-center gap-3">
          {match.teamALogo ? (
            <img src={match.teamALogo} alt={match.teamA} className="h-6 w-6 rounded object-contain" />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded bg-emerald-700 text-[10px] font-black text-white">
              {match.teamA.slice(0, 2).toUpperCase()}
            </span>
          )}
          <span className="text-sm font-semibold text-slate-900">{match.teamA}</span>
        </div>

        <div className="flex items-center gap-3">
          {match.teamBLogo ? (
            <img src={match.teamBLogo} alt={match.teamB} className="h-6 w-6 rounded object-contain" />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded bg-blue-800 text-[10px] font-black text-white">
              {match.teamB.slice(0, 2).toUpperCase()}
            </span>
          )}
          <span className="text-sm font-semibold text-slate-900">{match.teamB}</span>
        </div>

        <div className="text-xs font-semibold text-amber-600">
          {scheduleLine}
          {match.venue ? ` • ${match.venue}` : ""}
        </div>
      </div>

      <div className="flex items-center justify-end gap-5 border-t border-slate-200 bg-slate-100 px-4 py-2.5 text-[11px] font-bold tracking-wide text-slate-700">
        <Link href={match.pointsHref || "/points-table"} className="hover:text-emerald-700">
          POINTS TABLE
        </Link>
        <Link href={match.scheduleHref || "/matches"} className="hover:text-emerald-700">
          SCHEDULE
        </Link>
      </div>
    </div>
  );
}
