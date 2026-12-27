"use client";

import { useMemo, useState } from "react";

type BallRecord = {
  innings?: number;
  over?: number;
  ball?: number;
  striker?: string;
  bowler?: string;
  runs?: number;
  extraRuns?: number;
  extraType?: string;
  isWicket?: boolean;
  bowlerWicket?: boolean;
  isLegal?: boolean;
};

type PartnershipRow = {
  p1: string;
  p1R: number;
  p1B: number;
  p2: string;
  p2R: number;
  p2B: number;
  runs: number;
  balls: number;
};

type InningsLite = {
  runs: number;
  wickets: number;
  overs: string;
  crr: string;
  hasData: boolean;
  partnerships: PartnershipRow[];
};

type Props = {
  tab: "overs" | "graphs";
  allHistory: BallRecord[];
  inn1Team: string;
  inn2Team: string;
  inn1: InningsLite;
  inn2: InningsLite;
  scoreInn: number;
  setScoreInn: (n: number) => void;
};

type OverBallItem = {
  label: string;
  kind: "dot" | "run" | "mid" | "four" | "six" | "wicket";
  bowler: string;
  batter: string;
};

type OverGroup = {
  overNum: number;
  scoreAtEnd: string;
  bowler: string;
  batters: string[];
  balls: OverBallItem[];
  overRuns: number;
};

function groupOvers(allBalls: BallRecord[], innNo: number): OverGroup[] {
  const arr = allBalls.filter((b) => (b.innings || 1) === innNo);
  const groups: OverGroup[] = [];
  let totalRuns = 0;
  let totalWkts = 0;
  let legalCount = 0;
  let cur: OverGroup | null = null;

  for (const ball of arr) {
    const r = Number(ball.runs || 0);
    const ex = Number(ball.extraRuns || 0);
    const exType = (ball.extraType || "").toUpperCase();
    const legal = ball.isLegal !== false && exType !== "WD" && exType !== "NB";
    const isWkt = Boolean(ball.isWicket || ball.bowlerWicket);
    const bowler = ball.bowler || "Bowler";
    const batter = ball.striker || "Batter";

    const overIdx = Math.floor(legalCount / 6) + 1;
    if (!cur || cur.overNum !== overIdx) {
      cur = { overNum: overIdx, scoreAtEnd: "0-0", bowler, batters: [], balls: [], overRuns: 0 };
      groups.push(cur);
    }

    totalRuns += r + ex;
    if (isWkt) totalWkts += 1;
    if (legal) legalCount += 1;

    cur.bowler = bowler;
    if (!cur.batters.includes(batter)) cur.batters.push(batter);
    cur.overRuns += r + ex;
    cur.scoreAtEnd = `${totalRuns}-${totalWkts}`;

    const label = isWkt ? "W" : exType ? `${exType}` : r === 0 ? "•" : String(r);
    const kind: OverBallItem["kind"] = isWkt
      ? "wicket"
      : r === 6
      ? "six"
      : r === 4
      ? "four"
      : r === 2 || r === 3
      ? "mid"
      : r === 0 && !exType
      ? "dot"
      : "run";

    cur.balls.push({ label, kind, bowler, batter });
  }

  return groups;
}

export default function MatchOversGraphs({
  tab,
  allHistory,
  inn1Team,
  inn2Team,
  inn1,
  inn2,
  scoreInn,
  setScoreInn,
}: Props) {
  const [graphSub, setGraphSub] = useState<"ballmap" | "winprob" | "partnerships">("ballmap");
  const [filterBowler, setFilterBowler] = useState<string>("ALL");
  const [filterBatter, setFilterBatter] = useState<string>("ALL");

  const oversChrono = useMemo(() => groupOvers(allHistory, scoreInn), [allHistory, scoreInn]);
  const oversLatestFirst = useMemo(() => [...oversChrono].reverse(), [oversChrono]);
  const activeInn = scoreInn === 2 ? inn2 : inn1;
  const activeTeam = scoreInn === 2 ? inn2Team : inn1Team;

  const { allBowlers, allBatters } = useMemo(() => {
    const bw = new Set<string>();
    const bt = new Set<string>();
    for (const ov of oversChrono) {
      for (const b of ov.balls) {
        bw.add(b.bowler);
        bt.add(b.batter);
      }
    }
    return { allBowlers: Array.from(bw), allBatters: Array.from(bt) };
  }, [oversChrono]);

  if (tab === "overs") {
    return (
      <section className="w-full bg-white text-xs">
        <div className="flex gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => setScoreInn(1)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              scoreInn === 1 ? "bg-[#009270] !text-white" : "bg-[#e5ece9] !text-[#1f2937]"
            }`}
          >
            {inn1Team} (1st Inn)
          </button>
          <button
            type="button"
            onClick={() => setScoreInn(2)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              scoreInn === 2 ? "bg-[#009270] !text-white" : "bg-[#e5ece9] !text-[#1f2937]"
            }`}
          >
            {inn2Team} (2nd Inn)
          </button>
        </div>

        <div className="grid grid-cols-[68px_1fr_44px] bg-[#e8f5ee] px-4 py-2 font-semibold text-gray-700">
          <span>Overs</span>
          <span>Balls</span>
          <span className="text-right">Runs</span>
        </div>

        {oversLatestFirst.length === 0 ? (
          <p className="px-4 py-8 text-center text-gray-500">Over-by-over data match shuru hone par yahan aayega.</p>
        ) : (
          <div className="divide-y divide-gray-200">
            {oversLatestFirst.map((ov) => (
              <div key={ov.overNum} className="grid grid-cols-[68px_1fr_44px] items-center px-4 py-3">
                <div>
                  <div className="text-[13px] font-bold text-gray-900">Ov {ov.overNum}</div>
                  <div className="mt-0.5 text-[11px] text-gray-500">{ov.scoreAtEnd}</div>
                </div>

                <div className="min-w-0 pr-2">
                  <div className="mb-2 truncate text-[12px] text-gray-600">
                    {ov.bowler} to {ov.batters.join(" & ")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ov.balls.map((b, idx) => (
                      <span
                        key={idx}
                        className={`flex h-7 min-w-[28px] items-center justify-center rounded px-1 text-xs font-bold ${
                          b.kind === "wicket"
                            ? "bg-[#dc2626] text-white"
                            : b.kind === "four"
                            ? "bg-[#0284c7] text-white"
                            : b.kind === "six"
                            ? "bg-[#7c3aed] text-white"
                            : "bg-[#f1f5f9] text-gray-800"
                        }`}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-right text-sm font-extrabold text-gray-900">{ov.overRuns}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="w-full bg-white px-4 pb-6 pt-3 text-xs">
      <div className="flex gap-2 overflow-x-auto pb-3">
        {(
          [
            { key: "ballmap", label: "Ball Map" },
            { key: "winprob", label: "Win Probability" },
            { key: "partnerships", label: "Partnerships" },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setGraphSub(item.key)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              graphSub === item.key ? "bg-[#009270] !text-white" : "bg-[#e5ece9] !text-[#1f2937]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {graphSub === "ballmap" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <span className="text-sm font-bold text-gray-900">Filters</span>
              <div className="flex rounded-lg bg-gray-100 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setScoreInn(1);
                    setFilterBowler("ALL");
                    setFilterBatter("ALL");
                  }}
                  className={`rounded-md px-2.5 py-1 ${
                    scoreInn === 1 ? "bg-white !text-gray-900 shadow-sm" : "!bg-transparent !text-gray-600"
                  }`}
                >
                  {inn1Team} (1st)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScoreInn(2);
                    setFilterBowler("ALL");
                    setFilterBatter("ALL");
                  }}
                  className={`rounded-md px-2.5 py-1 ${
                    scoreInn === 2 ? "bg-white !text-gray-900 shadow-sm" : "!bg-transparent !text-gray-600"
                  }`}
                >
                  {inn2Team} (2nd)
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-gray-500">Bowlers</label>
                <select
                  value={filterBowler}
                  onChange={(e) => setFilterBowler(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900"
                >
                  <option value="ALL">All</option>
                  {allBowlers.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-gray-500">Batters</label>
                <select
                  value={filterBatter}
                  onChange={(e) => setFilterBatter(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900"
                >
                  <option value="ALL">All</option>
                  {allBatters.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 rounded-lg bg-[#f3f4f6] py-2.5 text-sm font-bold text-gray-900">
            <span>{activeTeam}</span>
            <span>{activeInn.runs}-{activeInn.wickets}</span>
            <span className="font-medium text-gray-600">{activeInn.overs} overs</span>
          </div>

          {oversChrono.length === 0 ? (
            <p className="py-6 text-center text-gray-500">Ball Map data match shuru hone par yahan aayega.</p>
          ) : (
            <div className="space-y-2">
              {oversChrono.map((ov) => (
                <div key={ov.overNum} className="flex items-center gap-2">
                  <span className="w-6 shrink-0 text-center text-xs font-semibold text-gray-500">{ov.overNum}</span>
                  <div className="grid flex-1 grid-cols-10 gap-1">
                    {Array.from({ length: 10 }).map((_, i) => {
                      const b = ov.balls[i];
                      if (!b) return <div key={i} className="h-7 rounded bg-[#f3f4f6]" />;
                      const matchFilter =
                        (filterBowler === "ALL" || b.bowler === filterBowler) &&
                        (filterBatter === "ALL" || b.batter === filterBatter);
                      const color = !matchFilter
                        ? "bg-gray-100 text-gray-300"
                        : b.kind === "wicket"
                        ? "bg-[#dc2626] text-white"
                        : b.kind === "six"
                        ? "bg-[#7c3aed] text-white"
                        : b.kind === "four"
                        ? "bg-[#38bdf8] text-white"
                        : b.kind === "mid"
                        ? "bg-[#93c5fd] text-[#1e3a8a]"
                        : b.kind === "run"
                        ? "bg-[#e0f2fe] text-[#0369a1]"
                        : "bg-[#eef6fb] text-[#0369a1]";
                      return (
                        <div key={i} className={`flex h-7 items-center justify-center rounded text-[11px] font-bold ${color}`}>
                          {b.label}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {graphSub === "winprob" && (() => {
        const rr1 = Number(inn1.crr) || 0;
        const rr2 = Number(inn2.crr) || 0;
        const p1 = rr1 + rr2 > 0 ? Math.round((rr1 / (rr1 + rr2)) * 100) : 50;
        const p2 = 100 - p1;
        return (
          <div className="rounded-xl border border-gray-200 p-4">
            <div className="mb-2 flex justify-between text-xs font-bold">
              <span>{inn1Team}: {p1}%</span>
              <span>{inn2Team}: {p2}%</span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-200">
              <div className="bg-[#009270]" style={{ width: `${p1}%` }} />
              <div className="bg-[#111827]" style={{ width: `${p2}%` }} />
            </div>
            <p className="mt-3 text-center text-[11px] text-gray-500">
              1st Inn CRR: {inn1.crr} · 2nd Inn CRR: {inn2.crr}
            </p>
          </div>
        );
      })()}

      {graphSub === "partnerships" && (
        <div className="space-y-2.5">
          {activeInn.partnerships.length === 0 ? (
            <p className="py-6 text-center text-gray-500">Partnership data abhi available nahi hai.</p>
          ) : (
            activeInn.partnerships.map((p, idx) => {
              const total = Math.max(1, p.p1R + p.p2R);
              return (
                <div key={idx} className="rounded-lg border border-gray-200 p-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1d4ed8]">{p.p1 || "-"} {p.p1R}({p.p1B})</span>
                    <span className="font-bold text-gray-900">{p.runs}({p.balls})</span>
                    <span className="font-semibold text-[#1d4ed8]">{p.p2R}({p.p2B}) {p.p2 || "-"}</span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-gray-100">
                    <div className="bg-[#009270]" style={{ width: `${(p.p1R / total) * 100}%` }} />
                    <div className="bg-[#0284c7]" style={{ width: `${(p.p2R / total) * 100}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
