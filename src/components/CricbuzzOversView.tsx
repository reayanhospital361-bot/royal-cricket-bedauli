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

type OverRow = {
  overNum: number;
  bowler: string;
  batters: string[];
  balls: { label: string; kind: "four" | "six" | "wicket" | "dot" | "run" }[];
  runs: number;
  cumRuns: number;
  cumWkts: number;
};

export default function CricbuzzOversView() {
  const [matches, setMatches] = useState<AnyObj[]>([]);
  const [subBalls, setSubBalls] = useState<AnyObj[]>([]);
  const [activeInn, setActiveInn] = useState<1 | 2>(1);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "publicMatches"), (snap) => {
      setMatches(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const match = useMemo(() => pickActiveMatch(matches), [matches]);

  useEffect(() => {
    if (!match?.id) return;
    if (Number(match.currentInnings) === 2 || match.innings2) setActiveInn(2);
    const unsub = onSnapshot(collection(db, "publicMatches", match.id, "balls"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as AnyObj)
        .sort((a, b) => Number(a.timestamp || a.createdAt || 0) - Number(b.timestamp || b.createdAt || 0));
      setSubBalls(list);
    });
    return () => unsub();
  }, [match?.id, match?.currentInnings, match?.innings2]);

  const overRows = useMemo<OverRow[]>(() => {
    if (!match) return [];

    const innData: AnyObj =
      (activeInn === 2 ? match.innings2 : match.innings1) ||
      (Array.isArray(match.innings) ? match.innings[activeInn - 1] : null) ||
      {};

    const rawBalls: AnyObj[] =
      subBalls.length > 0
        ? subBalls
        : Array.isArray(innData?.balls)
        ? innData.balls
        : Array.isArray(match.balls)
        ? match.balls
        : Array.isArray(match.ballByBall)
        ? match.ballByBall
        : Array.isArray(match.deliveries)
        ? match.deliveries
        : [];

    const innBalls = rawBalls.filter((b) => {
      if (b.innings === undefined && b.inning === undefined) return true;
      return Number(b.innings ?? b.inning) === activeInn;
    });

    if (innBalls.length === 0) return [];

    const map = new Map<number, { bowler: string; batters: Set<string>; balls: OverRow["balls"]; runs: number; wkts: number }>();
    let legalCount = 0;

    innBalls.forEach((b) => {
      const extraType = String(b.extraType || b.extra || "").toLowerCase();
      const isWideOrNb = extraType === "wd" || extraType === "wide" || extraType === "nb" || extraType === "noball";

      let ovNum = Number(b.over ?? b.overNumber ?? 0);
      if (!ovNum) {
        ovNum = Math.floor(legalCount / 6) + 1;
      } else if (String(b.over ?? "").includes(".")) {
        ovNum = Math.floor(Number(b.over)) + 1;
      }

      if (!map.has(ovNum)) {
        map.set(ovNum, { bowler: "", batters: new Set(), balls: [], runs: 0, wkts: 0 });
      }
      const entry = map.get(ovNum)!;

      if (b.bowler) entry.bowler = String(b.bowler);
      if (b.batter || b.striker || b.batsman) {
        entry.batters.add(String(b.batter || b.striker || b.batsman));
      }

      const r = Number(b.runs ?? b.totalRuns ?? 0) + Number(b.extraRuns ?? 0);
      const isWicket = Boolean(b.isWicket || b.wicket || b.out || String(b.event || "").toLowerCase() === "w");

      entry.runs += r;
      if (isWicket) entry.wkts += 1;

      let label = String(r);
      let kind: OverRow["balls"][number]["kind"] = "run";

      if (isWicket) {
        label = "W";
        kind = "wicket";
      } else if (extraType === "wd" || extraType === "wide") {
        label = r > 1 ? `${r}wd` : "Wd";
        kind = "run";
      } else if (extraType === "nb" || extraType === "noball") {
        label = r > 1 ? `${r}nb` : "Nb";
        kind = "run";
      } else if (r === 4) {
        label = "4";
        kind = "four";
      } else if (r === 6) {
        label = "6";
        kind = "six";
      } else if (r === 0) {
        label = "•";
        kind = "dot";
      }

      entry.balls.push({ label, kind });
      if (!isWideOrNb) legalCount += 1;
    });

    const sortedAsc = Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    let cumRuns = 0;
    let cumWkts = 0;

    const rows: OverRow[] = sortedAsc.map(([overNum, data]) => {
      cumRuns += data.runs;
      cumWkts += data.wkts;
      return {
        overNum,
        bowler: data.bowler || "Bowler",
        batters: Array.from(data.batters).slice(0, 2),
        balls: data.balls,
        runs: data.runs,
        cumRuns,
        cumWkts,
      };
    });

    return rows.reverse();
  }, [match, subBalls, activeInn]);

  if (!match) return null;

  const teamA = match.teamA || match.team1 || "Team 1";
  const teamB = match.teamB || match.team2 || "Team 2";

  return (
    <div className="bg-white pb-28">
      {/* Innings Switcher Pills (Cricbuzz Style) */}
      <div className="flex items-center gap-2 border-b border-slate-100 bg-white px-3 py-3">
        <button
          type="button"
          onClick={() => setActiveInn(1)}
          className="rounded-full px-4 py-1.5 text-xs font-bold transition"
          style={{
            backgroundColor: activeInn === 1 ? "#009270" : "#e2e8f0",
            color: activeInn === 1 ? "#ffffff" : "#1e293b",
          }}
        >
          {teamA} (1st Inn)
        </button>
        <button
          type="button"
          onClick={() => setActiveInn(2)}
          className="rounded-full px-4 py-1.5 text-xs font-bold transition"
          style={{
            backgroundColor: activeInn === 2 ? "#009270" : "#e2e8f0",
            color: activeInn === 2 ? "#ffffff" : "#1e293b",
          }}
        >
          {teamB} (2nd Inn)
        </button>
      </div>

      {/* 3-Column Header Bar */}
      <div
        className="grid grid-cols-[68px_1fr_48px] items-center border-b border-slate-200 px-3 py-2 text-xs font-semibold"
        style={{ backgroundColor: "#eef6f3", color: "#334155" }}
      >
        <span>Overs</span>
        <span>Balls</span>
        <span className="text-right">Runs</span>
      </div>

      {/* Over-by-Over Rows */}
      {overRows.length === 0 ? (
        <p className="px-4 py-8 text-center text-xs font-medium" style={{ color: "#64748b" }}>
          Is innings mein abhi koi over record nahi hua hai.
        </p>
      ) : (
        <div className="divide-y divide-slate-200">
          {overRows.map((ov) => (
            <div
              key={ov.overNum}
              className="grid grid-cols-[68px_1fr_48px] items-center bg-white px-3 py-3.5"
            >
              {/* Left: Ov X + Cumulative Score */}
              <div className="border-r border-slate-100 pr-2">
                <p className="text-[13px] font-bold" style={{ color: "#0f172a" }}>
                  Ov {ov.overNum}
                </p>
                <p className="mt-0.5 text-[11px] font-medium" style={{ color: "#64748b" }}>
                  {ov.cumRuns}-{ov.cumWkts}
                </p>
              </div>

              {/* Middle: Bowler to Batters + Square Ball Tiles */}
              <div className="min-w-0 px-3">
                <p className="truncate text-xs font-medium" style={{ color: "#475569" }}>
                  {ov.bowler}
                  {ov.batters.length > 0 ? ` to ${ov.batters.join(" & ")}` : ""}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {ov.balls.map((b, idx) => {
                    const bg =
                      b.kind === "four"
                        ? "#0284c7"
                        : b.kind === "six"
                        ? "#009270"
                        : b.kind === "wicket"
                        ? "#dc2626"
                        : "#f1f5f9";
                    const fg =
                      b.kind === "four" || b.kind === "six" || b.kind === "wicket"
                        ? "#ffffff"
                        : "#0f172a";

                    return (
                      <span
                        key={idx}
                        className="inline-flex h-6 min-w-[24px] items-center justify-center rounded px-1 text-xs font-bold"
                        style={{ backgroundColor: bg, color: fg }}
                      >
                        {b.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Right: Runs in Over */}
              <div className="text-right">
                <span className="text-sm font-extrabold" style={{ color: "#0f172a" }}>
                  {ov.runs}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
