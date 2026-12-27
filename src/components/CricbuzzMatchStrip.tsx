"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type MatchDoc = {
  id: string;
  tournamentName?: string;
  series?: string;
  title?: string;
  teamA?: string;
  teamB?: string;
  team1?: string;
  team2?: string;
  scoreA?: string;
  scoreB?: string;
  overs?: number | string;
  date?: string;
  time?: string;
  venue?: string;
  status?: string;
  result?: string;
  createdAt?: number;
};

function getMatchState(m: MatchDoc): "LIVE" | "UPCOMING" | "RESULT" {
  const s = String(m.status || "").toLowerCase();
  if (s === "live" || s === "ongoing" || s === "in progress") return "LIVE";
  if (s === "completed" || s === "finished" || Boolean(m.result)) return "RESULT";
  return "UPCOMING";
}

export default function CricbuzzMatchStrip() {
  const [matches, setMatches] = useState<MatchDoc[]>([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "matches"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MatchDoc);
      setMatches(list);
    });
    return () => unsub();
  }, []);

  const ordered = useMemo(() => {
    const rank = (m: MatchDoc) => {
      const st = getMatchState(m);
      return st === "LIVE" ? 0 : st === "UPCOMING" ? 1 : 2;
    };
    return [...matches].sort((a, b) => rank(a) - rank(b) || (b.createdAt || 0) - (a.createdAt || 0));
  }, [matches]);

  if (ordered.length === 0) return null;

  return (
    <section className="mx-auto max-w-5xl px-3 pt-3 pb-1">
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
        {ordered.map((m) => {
          const st = getMatchState(m);
          const tA = m.teamA || m.team1 || "Team A";
          const tB = m.teamB || m.team2 || "Team B";
          const tour = m.tournamentName || m.series || m.title || "Royal Cricket Bedauli";
          const href = st === "LIVE" ? "/live-score" : st === "RESULT" ? "/scorecards" : "/matches";

          const pillBg = st === "LIVE" ? "#dc2626" : st === "RESULT" ? "#009270" : "#334155";
          const pillLabel = st === "LIVE" ? "LIVE" : m.overs ? `${m.overs} Ov` : st === "RESULT" ? "Result" : "Match";

          const statusText =
            m.result ||
            (st === "LIVE"
              ? "Match in progress · Tap for Live Score"
              : `${m.date || "Upcoming"}${m.time ? ` • ${m.time}` : ""}`);

          const statusColor = st === "LIVE" ? "#dc2626" : st === "RESULT" ? "#007a5e" : "#b45309";

          return (
            <Link
              key={m.id}
              href={href}
              className="flex w-[285px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-[#009270]"
            >
              <div className="space-y-2.5 p-3">
                {/* Top Row: Tournament + Badge */}
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[11px] font-semibold" style={{ color: "#64748b" }}>
                    {tour}
                  </p>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide"
                    style={{ backgroundColor: pillBg, color: "#ffffff" }}
                  >
                    {pillLabel}
                  </span>
                </div>

                {/* Team 1 Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-[10px] font-black"
                      style={{ backgroundColor: "#009270", color: "#ffffff" }}
                    >
                      {tA.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="truncate text-sm font-bold" style={{ color: "#0f172a" }}>
                      {tA}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-black" style={{ color: "#0f172a" }}>
                    {m.scoreA || ""}
                  </span>
                </div>

                {/* Team 2 Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-[10px] font-black"
                      style={{ backgroundColor: "#0b2a5b", color: "#fef08a" }}
                    >
                      {tB.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="truncate text-sm font-bold" style={{ color: "#0f172a" }}>
                      {tB}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-black" style={{ color: "#0f172a" }}>
                    {m.scoreB || ""}
                  </span>
                </div>

                {/* Status / Result Line */}
                <p className="truncate pt-0.5 text-xs font-bold" style={{ color: statusColor }}>
                  {statusText}
                </p>
              </div>

              {/* Bottom Grey Footer Bar (Cricbuzz style) */}
              <div
                className="flex items-center justify-end gap-3 border-t border-slate-200 px-3 py-2 text-[10px] font-black uppercase tracking-wider"
                style={{ backgroundColor: "#eceff1", color: "#334155" }}
              >
                <span>{st === "LIVE" ? "LIVE SCORE" : st === "RESULT" ? "SCORECARD" : "SCHEDULE"}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
