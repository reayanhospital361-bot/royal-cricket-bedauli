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

function ord(n: number) {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
}

export default function ScorecardExtras({ innings }: { innings?: number }) {
  const [matches, setMatches] = useState<AnyObj[]>([]);
  const [teams, setTeams] = useState<AnyObj[]>([]);
  const [subBalls, setSubBalls] = useState<AnyObj[]>([]);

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

  useEffect(() => {
    if (!match?.id) return;
    const u = onSnapshot(collection(db, "matches", match.id, "balls"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as AnyObj)
        .sort((a, b) => Number(a.timestamp || a.createdAt || 0) - Number(b.timestamp || b.createdAt || 0));
      setSubBalls(list);
    });
    return () => u();
  }, [match?.id]);

  const { yetToBat, partnerships } = useMemo(() => {
    if (!match) {
      return {
        yetToBat: [] as string[],
        partnerships: [] as { label: string; batters: string; runs: number; balls: number }[],
      };
    }

    const innNum = innings || Number(match.currentInnings || (match.innings2 ? 2 : 1));
    const innData: AnyObj =
      (innNum === 2 ? match.innings2 : match.innings1) ||
      (Array.isArray(match.innings) ? match.innings[innNum - 1] : null) ||
      match;

    const allBalls: AnyObj[] =
      subBalls.length > 0
        ? subBalls
        : Array.isArray(innData?.balls)
        ? innData.balls
        : Array.isArray(match.balls)
        ? match.balls
        : Array.isArray(match.deliveries)
        ? match.deliveries
        : Array.isArray(match.ballByBall)
        ? match.ballByBall
        : [];

    const innBalls = allBalls.filter((b) => {
      const bi = Number(b.innings || b.inning || innNum);
      return bi === innNum;
    });
    const activeBalls = innBalls.length > 0 ? innBalls : allBalls;

    // 1. Collect batters who already batted
    const battedNames = new Set<string>();
    const battingList: AnyObj[] = Array.isArray(innData?.batting)
      ? innData.batting
      : Array.isArray(innData?.batters)
      ? innData.batters
      : [];

    battingList.forEach((b) => {
      const n = String(b.name || b.playerName || "").trim();
      if (n) battedNames.add(n.toLowerCase());
    });
    activeBalls.forEach((b) => {
      [b.batter, b.striker, b.nonStriker, b.batsman].forEach((n) => {
        if (n) battedNames.add(String(n).trim().toLowerCase());
      });
    });
    if (match.striker) battedNames.add(String(match.striker).trim().toLowerCase());
    if (match.nonStriker) battedNames.add(String(match.nonStriker).trim().toLowerCase());

    // 2. Yet to Bat from squad / teams
    const battingTeamName = String(
      innData?.battingTeam ||
        match.battingTeam ||
        (innNum === 2 ? match.teamB || match.team2 : match.teamA || match.team1) ||
        ""
    ).toLowerCase();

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

    // 3. Build Partnerships (from balls -> explicit partnerships -> live pair fallback)
    const parts: { label: string; batters: string; runs: number; balls: number }[] = [];

    if (activeBalls.length > 0) {
      let wkt = 1;
      let pRuns = 0;
      let pBalls = 0;
      let pair = new Set<string>();

      activeBalls.forEach((b) => {
        const r = Number(b.runs ?? b.totalRuns ?? 0) + Number(b.extraRuns ?? 0);
        const isExtraNoBallOrWide =
          String(b.extraType || b.extra || "").toLowerCase() === "wd" ||
          String(b.extraType || b.extra || "").toLowerCase() === "wide" ||
          String(b.extraType || b.extra || "").toLowerCase() === "nb" ||
          String(b.extraType || b.extra || "").toLowerCase() === "noball";

        pRuns += r;
        if (!isExtraNoBallOrWide) pBalls += 1;

        if (b.batter || b.striker) pair.add(String(b.batter || b.striker).trim());
        if (b.nonStriker) pair.add(String(b.nonStriker).trim());

        const isWicket = Boolean(b.isWicket || b.wicket || b.out || String(b.event || "").toLowerCase() === "w");
        if (isWicket) {
          parts.push({
            label: `${ord(wkt)} Wicket`,
            batters: Array.from(pair).slice(0, 2).join(" & ") || "Partnership",
            runs: pRuns,
            balls: pBalls,
          });
          wkt += 1;
          pRuns = 0;
          pBalls = 0;
          pair = new Set<string>();
        }
      });

      if (pRuns > 0 || pBalls > 0) {
        parts.push({
          label: `${ord(wkt)} Wicket (Unbroken)`,
          batters: Array.from(pair).slice(0, 2).join(" & ") || "Current Pair",
          runs: pRuns,
          balls: pBalls,
        });
      }
    } else if (Array.isArray(innData?.partnerships) && innData.partnerships.length > 0) {
      innData.partnerships.forEach((p: AnyObj, i: number) => {
        parts.push({
          label: `${ord(i + 1)} Wicket`,
          batters: p.batters || `${p.batter1 || "Batter 1"} & ${p.batter2 || "Batter 2"}`,
          runs: Number(p.runs || 0),
          balls: Number(p.balls || 0),
        });
      });
    } else {
      const pRuns = Number(
        innData?.partnershipRuns ??
          match.partnershipRuns ??
          innData?.runs ??
          match.runs ??
          0
      );
      const pBalls = Number(
        innData?.partnershipBalls ??
          match.partnershipBalls ??
          innData?.balls ??
          match.ballsCount ??
          0
      );
      const pairNames = [
        match.striker || battingList[0]?.name,
        match.nonStriker || battingList[1]?.name,
      ].filter(Boolean);

      if (pRuns > 0 || pBalls > 0 || pairNames.length > 0) {
        parts.push({
          label: "Current Partnership",
          batters: pairNames.join(" & ") || "Opening Pair",
          runs: pRuns,
          balls: pBalls,
        });
      }
    }

    return { yetToBat: yet, partnerships: parts };
  }, [match, teams, subBalls, innings]);

  if (!match) return null;

  return (
    <div className="my-3 space-y-3">
      {/* YET TO BAT */}
      <div className="border-y border-slate-200 bg-white px-4 py-3">
        <p className="text-xs font-bold" style={{ color: "#0f172a" }}>
          Yet to Bat
        </p>
        {yetToBat.length > 0 ? (
          <p className="mt-1.5 text-xs font-medium leading-relaxed" style={{ color: "#1d4ed8" }}>
            {yetToBat.join(", ")}
          </p>
        ) : (
          <p className="mt-1 text-xs" style={{ color: "#64748b" }}>
            Squad players Admin → Teams mein add karne par yahan show honge.
          </p>
        )}
      </div>

      {/* PARTNERSHIPS */}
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
