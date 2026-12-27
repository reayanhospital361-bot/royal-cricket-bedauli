"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type AnyObj = Record<string, any>;

function pickActiveMatch(arr: AnyObj[]): AnyObj | null {
  if (typeof window !== "undefined") {
    const mid = new URLSearchParams(window.location.search).get("matchId");
    if (mid) {
      const found = arr.find((m) => m.id === mid);
      if (found) return found;
    }
  }
  const live = arr.filter((m) => String(m.status || "").toLowerCase() === "live");
  if (live.length > 0) return live[0];
  const done = arr.filter((m) => {
    const st = String(m.status || "").toLowerCase();
    return st === "completed" || st === "finished" || Boolean(m.result);
  });
  return (done.length > 0 ? done : arr)[0] || null;
}

export default function ScorecardExtras({ innings }: { innings?: number }) {
  const [matches, setMatches] = useState<AnyObj[]>([]);
  const [teams, setTeams] = useState<AnyObj[]>([]);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "matches"), (snap) => {
      setMatches(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const u2 = onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => { u1(); u2(); };
  }, []);

  const match = useMemo(() => pickActiveMatch(matches), [matches]);

  const { yetToBat, partnerships } = useMemo(() => {
    if (!match) return { yetToBat: [] as string[], partnerships: [] as { label: string; batters: string; runs: number; balls: number }[] };

    const innNum = innings || match.currentInnings || (match.innings2 ? 2 : 1);
    const innData: AnyObj =
      (innNum === 2 ? match.innings2 : match.innings1) ||
      (Array.isArray(match.innings) ? match.innings[innNum - 1] : null) ||
      match;

    const battingTeamName = String(
      innData?.battingTeam ||
        (innNum === 2 ? match.teamB || match.team2 : match.teamA || match.team1) ||
        ""
    ).toLowerCase();

    // 1. Batters who already batted
    const battingList: AnyObj[] = Array.isArray(innData?.batting)
      ? innData.batting
      : Array.isArray(innData?.batters)
      ? innData.batters
      : [];

    const battedNames = new Set(
      battingList.map((b) => String(b.name || b.playerName || "").trim().toLowerCase()).filter(Boolean)
    );

    // 2. Full squad from match or teams collection
    const matchedTeam = teams.find(
      (t) => String(t.name || t.teamName || "").trim().toLowerCase() === battingTeamName
    );
    const rawSquad: any[] =
      (innNum === 2 ? match.squadB || match.teamBPlayers : match.squadA || match.teamAPlayers) ||
      matchedTeam?.players ||
      matchedTeam?.squad ||
      [];

    const yet = rawSquad
      .map((p) => (typeof p === "string" ? p : p?.name || p?.playerName || ""))
      .map((n) => String(n).trim())
      .filter((n) => n && !battedNames.has(n.toLowerCase()));

    // 3. Partnerships from balls/fow or current batting pair
    const parts: { label: string; batters: string; runs: number; balls: number }[] = [];
    if (Array.isArray(innData?.partnerships) && innData.partnerships.length > 0) {
      innData.partnerships.forEach((p: AnyObj, i: number) => {
        parts.push({
          label: `${i + 1}${i === 0 ? "st" : i === 1 ? "nd" : i === 2 ? "rd" : "th"} Wicket`,
          batters: p.batters || `${p.batter1 || "Batter 1"} & ${p.batter2 || "Batter 2"}`,
          runs: Number(p.runs || 0),
          balls: Number(p.balls || 0),
        });
      });
    } else if (Array.isArray(innData?.fallOfWickets) && innData.fallOfWickets.length > 0) {
      let prevRuns = 0;
      innData.fallOfWickets.forEach((f: AnyObj, i: number) => {
        const score = Number(f.score ?? f.runs ?? 0);
        parts.push({
          label: `${i + 1}${i === 0 ? "st" : i === 1 ? "nd" : i === 2 ? "rd" : "th"} Wicket`,
          batters: f.batter || f.player || "Partnership",
          runs: Math.max(0, score - prevRuns),
          balls: Number(f.balls || 0),
        });
        prevRuns = score;
      });
      const totalRuns = Number(innData?.runs ?? innData?.score ?? 0);
      if (totalRuns > prevRuns) {
        const notOut = battingList
          .filter((b) => !b.out && String(b.status || "").toLowerCase() !== "out")
          .map((b) => b.name || b.playerName)
          .filter(Boolean);
        parts.push({
          label: `Unbroken`,
          batters: notOut.length >= 2 ? `${notOut[0]} & ${notOut[1]}` : notOut[0] || "Current Pair",
          runs: totalRuns - prevRuns,
          balls: 0,
        });
      }
    } else if (battingList.length > 0) {
      const totalRuns = battingList.reduce((acc, b) => acc + Number(b.runs || 0), 0);
      const totalBalls = battingList.reduce((acc, b) => acc + Number(b.balls || 0), 0);
      const names = battingList.slice(0, 2).map((b) => b.name || b.playerName).filter(Boolean);
      parts.push({
        label: "1st Wicket",
        batters: names.join(" & ") || "Opening Pair",
        runs: totalRuns,
        balls: totalBalls,
      });
    }

    return { yetToBat: yet, partnerships: parts };
  }, [match, teams, innings]);

  if (!match) return null;

  return (
    <div className="my-3 space-y-3">
      {/* YET TO BAT (Cricbuzz Style) */}
      <div className="border-y border-slate-200 bg-white px-4 py-3">
        <p className="text-xs font-bold" style={{ color: "#0f172a" }}>
          Yet to Bat
        </p>
        {yetToBat.length > 0 ? (
          <p className="mt-1.5 text-xs leading-relaxed font-medium" style={{ color: "#1d4ed8" }}>
            {yetToBat.join(", ")}
          </p>
        ) : (
          <p className="mt-1 text-xs" style={{ color: "#64748b" }}>
            Squad players Admin → Teams mein add karne par yahan show honge.
          </p>
        )}
      </div>

      {/* PARTNERSHIPS (Cricbuzz Style) */}
      <div className="overflow-hidden border-y border-slate-200 bg-white">
        <div
          className="flex items-center justify-between px-4 py-2 text-xs font-bold"
          style={{ backgroundColor: "#eceff1", color: "#334155" }}
        >
          <span>Partnerships</span>
          <span>Runs (Balls)</span>
        </div>

        <div className="divide-y divide-slate-100">
          {partnerships.length === 0 ? (
            <p className="px-4 py-3 text-xs" style={{ color: "#64748b" }}>
              Partnership data abhi available nahi hai.
            </p>
          ) : (
            partnerships.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between px-4 py-2.5">
                <div className="min-w-0 pr-3">
                  <p className="text-[11px] font-bold uppercase" style={{ color: "#007a5e" }}>
                    {p.label}
                  </p>
                  <p className="truncate text-xs font-semibold" style={{ color: "#1d4ed8" }}>
                    {p.batters}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-black" style={{ color: "#0f172a" }}>
                  {p.runs}
                  {p.balls > 0 ? ` (${p.balls})` : ""}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
