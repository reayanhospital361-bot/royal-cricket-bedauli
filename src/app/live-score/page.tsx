"use client";

import { PublicNav } from "@/components/PublicShell";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type InningsScore = {
  runs?: number;
  wickets?: number;
  balls?: number;
  battingTeam?: string;
};

type BallRecord = {
  innings?: number;
  label?: string;
  striker?: string;
  bowler?: string;
  batterRuns?: number;
  extraRuns?: number;
  extraType?: string;
  extrasType?: string;
  runs?: number;
  legal?: boolean;
  wicket?: boolean;
  wicketType?: string;
  dismissedPlayer?: string;
  bowlerWicket?: boolean;
};

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  tournament?: string;
  venue?: string;
  matchDate?: string;
  overs?: number;
  status?: string;
  liveScore?: {
    runs?: number;
    wickets?: number;
    balls?: number;
    innings?: number;
  };
  inningsScores?: Record<string, InningsScore>;
  currentBattingTeam?: string;
  winner?: string;
  result?: string;
  scoreHistory?: BallRecord[];
  playerOfMatch?: string;
};

type FilterType = "All" | "Live" | "Upcoming" | "Completed";

function oversText(balls = 0) {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

function runRate(runs = 0, balls = 0) {
  if (balls <= 0) return "0.00";
  return ((runs * 6) / balls).toFixed(2);
}

function statusStyle(status = "") {
  if (status === "Live") return "bg-red-100 text-red-700";
  if (status === "Completed") return "bg-blue-100 text-blue-800";
  return "bg-green-100 text-green-800";
}

export default function PublicLiveScore() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<FilterType>("All");
  const [scorecardInnings, setScorecardInnings] = useState<Record<string, number>>({});

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "publicMatches"),
      (snap) => {
        setMatches(
          snap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          })) as Match[]
        );
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Live score error:", err);
        setError("Live score load nahi ho saka. Please refresh karein.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const sorted = useMemo(() => {
    return [...matches].sort((a, b) => {
      const rank = (status = "") =>
        status === "Live" ? 0 : status === "Upcoming" ? 1 : 2;

      return rank(a.status) - rank(b.status);
    });
  }, [matches]);

  const filtered = useMemo(() => {
    if (filter === "All") return sorted;
    return sorted.filter((m) => (m.status || "Upcoming") === filter);
  }, [sorted, filter]);

  const counts = {
    All: matches.length,
    Live: matches.filter((m) => m.status === "Live").length,
    Upcoming: matches.filter((m) => m.status === "Upcoming").length,
    Completed: matches.filter((m) => m.status === "Completed").length,
  };

  return (
    <main className="min-h-screen bg-[#eef1ef] p-3 text-[#183b32] sm:p-5 md:p-8">
      <PublicNav />

      <div className="mx-auto max-w-6xl">
        <header className="mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-green-900 to-green-700 p-5 text-white shadow-lg sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[3px] text-yellow-300">
                ROYAL CRICKET CLUB
              </p>
              <h1 className="mt-2 text-2xl font-black text-yellow-300 sm:text-3xl">
                ROYAL CRICKET BEDAULI
              </h1>
              <p className="mt-2 text-sm text-green-100">
                Bedauli, Kapilvastu, Nepal
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center">
              <p className="text-2xl font-black">{counts.Live}</p>
              <p className="text-xs font-bold text-green-100">LIVE MATCHES</p>
            </div>
          </div>
          <p className="mt-5 border-t border-white/20 pt-3 text-sm font-semibold text-green-100">
            Public Live Score · Real-time Match Updates
          </p>
        </header>

        <div className="mb-5 flex flex-wrap gap-2">
          <a
            className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold text-[#183b32] shadow-sm"
            href="/"
          >
            Home
          </a>
          <a
            className="rounded-lg bg-green-800 px-4 py-2 text-sm font-bold text-white shadow-sm"
            href="/matches"
          >
            All Matches
          </a>
          <a
            className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-green-800 shadow-sm"
            href="/points-table"
          >
            Points Table & NRR
          </a>
        </div>

        <section className="mb-5 rounded-2xl border border-green-100 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex flex-wrap gap-2">
            {(["All", "Live", "Upcoming", "Completed"] as FilterType[]).map(
              (item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                    filter === item
                      ? "bg-green-800 text-white shadow"
                      : "bg-[#eef1ef] text-green-900 hover:bg-green-100"
                  }`}
                >
                  {item} ({counts[item]})
                </button>
              )
            )}
          </div>
        </section>

        {loading && (
          <div className="rounded-2xl bg-white p-8 text-center font-semibold text-green-800 shadow-sm">
            <p className="animate-pulse">Live matches load ho rahe hain...</p>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="rounded-2xl border border-green-100 bg-white p-8 text-center shadow-sm">
            <div className="mb-2 text-4xl">🏏</div>
            <h2 className="text-lg font-black text-green-900">
              {filter === "All"
                ? "Abhi koi match available nahi hai."
                : `Abhi koi ${filter.toLowerCase()} match nahi hai.`}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Match publish hone par yahan automatically dikhai dega.
            </p>
          </div>
        )}

        <div className="grid gap-5">
          {filtered.map((m) => {
            const s = m.liveScore || {};
            const innings = s.innings || 1;
            const batting =
              m.currentBattingTeam === "B" ? m.teamB : m.teamA;
            const bowling =
              m.currentBattingTeam === "B" ? m.teamA : m.teamB;

            const runs = s.runs || 0;
            const wickets = s.wickets || 0;
            const balls = s.balls || 0;
            const totalOvers = m.overs || 0;
            const totalBalls = totalOvers * 6;
            const ballsRemaining = Math.max(totalBalls - balls, 0);

            const firstInnings = m.inningsScores?.["1"];
            const secondInnings = m.inningsScores?.["2"];

            const selectedInnings = scorecardInnings[m.id] || innings;
            const history = (m.scoreHistory || []).filter(
              (ball) => Number(ball.innings || 1) === selectedInnings
            );

            const battingStats: Record<string, {
              runs: number; balls: number; fours: number; sixes: number; out: boolean;
            }> = {};

            const bowlingStats: Record<string, {
              balls: number; runs: number; wickets: number;
            }> = {};

            const fallOfWickets: {
              score: number; over: string; player: string; type: string;
            }[] = [];

            let runningScore = 0;
            let runningBalls = 0;

            history.forEach((ball) => {
              const batter = ball.striker || "Unknown";
              const bowlerName = ball.bowler || "Unknown";
              const batterRuns = Number(ball.batterRuns || 0);
              const extraRuns = Number(ball.extraRuns || 0);
              const extraType = String(ball.extraType || ball.extrasType || "").toLowerCase();
              const isWide = extraType.includes("wide");
              const isBye = extraType.includes("bye") || extraType.includes("leg");

              if (!battingStats[batter]) {
                battingStats[batter] = { runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
              }

              battingStats[batter].runs += batterRuns;
              if (!isWide) battingStats[batter].balls += 1;
              if (batterRuns === 4) battingStats[batter].fours += 1;
              if (batterRuns === 6) battingStats[batter].sixes += 1;

              if (!bowlingStats[bowlerName]) {
                bowlingStats[bowlerName] = { balls: 0, runs: 0, wickets: 0 };
              }

              if (ball.legal) bowlingStats[bowlerName].balls += 1;
              if (!isBye) bowlingStats[bowlerName].runs += Number(ball.runs || 0) + extraRuns;
              if (ball.bowlerWicket) bowlingStats[bowlerName].wickets += 1;

              runningScore += Number(ball.runs || 0) + extraRuns;
              if (ball.legal) runningBalls += 1;

              if (ball.wicket) {
                const dismissed = ball.dismissedPlayer || batter;
                if (battingStats[dismissed]) battingStats[dismissed].out = true;
                fallOfWickets.push({
                  score: runningScore,
                  over: oversText(runningBalls),
                  player: dismissed,
                  type: ball.wicketType || "Wicket",
                });
              }
            });

            const battingRows = Object.entries(battingStats);
            const bowlingRows = Object.entries(bowlingStats);

            const commentaryItems = history.map((ball, index) => {
              const batter = ball.striker || "Batter";
              const bowler = ball.bowler || "Bowler";
              const batterRuns = Number(ball.batterRuns || 0);
              const extraRuns = Number(ball.extraRuns || 0);
              const totalRuns = Number(ball.runs || 0) + extraRuns;
              const extraType = String(ball.extraType || ball.extrasType || "");
              let description = `${batter} scored ${totalRuns} run${totalRuns === 1 ? "" : "s"}`;

              if (ball.wicket) {
                description = `WICKET! ${ball.dismissedPlayer || batter} dismissed (${ball.wicketType || "Wicket"})`;
              } else if (batterRuns === 6) {
                description = `SIX! ${batter} smashed it over the boundary`;
              } else if (batterRuns === 4) {
                description = `FOUR! ${batter} finds the boundary`;
              } else if (extraRuns > 0) {
                description = `${extraType || "Extra"} · ${totalRuns} run${totalRuns === 1 ? "" : "s"}`;
              } else if (totalRuns === 0) {
                description = `Dot ball · ${batter}`;
              }

              return {
                id: index,
                batter,
                bowler,
                totalRuns,
                description,
                over: ball.legal
                  ? `${Math.floor(history.slice(0, index + 1).filter((b) => b.legal).length / 6)}.${history.slice(0, index + 1).filter((b) => b.legal).length % 6}`
                  : "Extra",
                wicket: Boolean(ball.wicket),
                boundary: batterRuns === 4 || batterRuns === 6,
              };
            });

            const commentaryOvers: { over: string; items: typeof commentaryItems }[] = [];
            commentaryItems.forEach((item) => {
              const overNumber = item.over === "Extra"
                ? Math.max(0, Math.ceil(Number(history.slice(0, item.id + 1).filter((b) => b.legal).length) / 6))
                : Math.floor(Number(item.over.split(".")[0]));
              const label = `Over ${overNumber + 1}`;
              let group = commentaryOvers.find((entry) => entry.over === label);
              if (!group) {
                group = { over: label, items: [] };
                commentaryOvers.push(group);
              }
              group.items.push(item);
            });

            const target =
              innings === 2 && firstInnings
                ? (firstInnings.runs || 0) + 1
                : 0;

            const runsNeeded = Math.max(target - runs, 0);
            const requiredRate =
              innings === 2 && ballsRemaining > 0
                ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
                : innings === 2 && runsNeeded > 0
                  ? "N/A"
                  : "0.00";

            return (
              <article
                key={m.id}
                className="overflow-hidden rounded-2xl border border-green-200 bg-white shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-green-100 bg-[#f7faf8] px-4 py-3 sm:px-5">
                  <div>
                    <p className="text-sm font-black text-green-800">
                      {m.tournament || "Friendly Match"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {m.venue || "Venue not set"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-black ${statusStyle(
                      m.status
                    )}`}
                  >
                    {m.status || "Upcoming"}
                  </span>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
                    <div className="min-w-0">
                      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-xl font-black text-green-900">
                        {m.teamA?.charAt(0) || "A"}
                      </div>
                      <h2 className="break-words text-sm font-black sm:text-lg">
                        {m.teamA}
                      </h2>
                    </div>

                    <span className="rounded-lg bg-yellow-100 px-3 py-2 text-sm font-black text-green-900">
                      VS
                    </span>

                    <div className="min-w-0">
                      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-xl font-black text-green-900">
                        {m.teamB?.charAt(0) || "B"}
                      </div>
                      <h2 className="break-words text-sm font-black sm:text-lg">
                        {m.teamB}
                      </h2>
                    </div>
                  </div>

                  {m.status === "Upcoming" ? (
                    <div className="rounded-xl bg-[#edf5ef] p-4 text-center">
                      <p className="font-black text-green-900">
                        Match Coming Soon
                      </p>
                      <p className="mt-2 text-sm text-green-800">
                        {m.matchDate || "Date not set"} · {m.overs || "-"} Overs
                      </p>
                      <p className="mt-1 text-xs text-gray-600">
                        {m.venue || "Venue not set"}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-xl bg-[#edf1ef] p-4 sm:p-5">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-green-800">
                            {m.status === "Completed"
                              ? "MATCH RESULT"
                              : `INNINGS ${innings} · ${batting} BATTING`}
                          </p>
                          <span className="text-xs font-bold text-gray-600">
                            {m.overs || "-"} Overs Match
                          </span>
                        </div>

                        <div className="flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-gray-500">
                              {batting}
                            </p>
                            <p className="text-4xl font-black tracking-tight text-green-950 sm:text-5xl">
                              {runs}/{wickets}
                            </p>
                            <p className="mt-2 text-sm font-semibold text-gray-600">
                              Overs {oversText(balls)} / {m.overs || "-"}
                            </p>
                          </div>

                          <div className="rounded-xl bg-white px-4 py-3 text-center shadow-sm">
                            <p className="text-xs font-bold text-gray-500">
                              CRR
                            </p>
                            <p className="text-2xl font-black text-green-800">
                              {runRate(runs, balls)}
                            </p>
                          </div>
                        </div>

                        {innings === 2 && target > 0 && (
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <div className="rounded-lg bg-white p-3">
                              <p className="text-xs font-semibold text-gray-500">
                                Target
                              </p>
                              <p className="text-xl font-black text-green-900">
                                {target}
                              </p>
                            </div>
                            <div className="rounded-lg bg-white p-3">
                              <p className="text-xs font-semibold text-gray-500">
                                Runs Needed
                              </p>
                              <p className="text-xl font-black text-green-900">
                                {runsNeeded}
                              </p>
                            </div>
                            <div className="rounded-lg bg-white p-3">
                              <p className="text-xs font-semibold text-gray-500">
                                Balls Remaining
                              </p>
                              <p className="text-xl font-black text-green-900">
                                {ballsRemaining}
                              </p>
                            </div>
                            <div className="rounded-lg bg-white p-3">
                              <p className="text-xs font-semibold text-gray-500">
                                Required Run Rate
                              </p>
                              <p className="text-xl font-black text-green-900">
                                {requiredRate}
                              </p>
                            </div>
                          </div>
                        )}

                        {firstInnings && (
                          <div className="mt-4 rounded-lg border border-green-100 bg-white p-3">
                            <p className="text-xs font-bold text-gray-500">
                              FIRST INNINGS
                            </p>
                            <p className="mt-1 font-black text-green-900">
                              {firstInnings.battingTeam || bowling}{" "}
                              {firstInnings.runs || 0}/
                              {firstInnings.wickets || 0}
                              <span className="ml-2 text-xs font-semibold text-gray-500">
                                ({oversText(firstInnings.balls || 0)} Overs)
                              </span>
                            </p>
                          </div>
                        )}

                        {secondInnings && (
                          <div className="mt-2 rounded-lg border border-green-100 bg-white p-3">
                            <p className="text-xs font-bold text-gray-500">
                              SECOND INNINGS
                            </p>
                            <p className="mt-1 font-black text-green-900">
                              {secondInnings.battingTeam || batting}{" "}
                              {secondInnings.runs || 0}/
                              {secondInnings.wickets || 0}
                              <span className="ml-2 text-xs font-semibold text-gray-500">
                                ({oversText(secondInnings.balls || 0)} Overs)
                              </span>
                            </p>
                          </div>
                        )}
                      </div>

                      {m.status !== "Upcoming" && (
                    <div className="mt-4 rounded-xl border border-green-200 bg-white p-3">
                      <p className="mb-3 text-sm font-black text-green-900">SELECT INNINGS SCORECARD</p>
                      <div className="flex flex-wrap gap-2">
                        {[1, 2].map((number) => (
                          <button
                            key={number}
                            type="button"
                            onClick={() => setScorecardInnings((prev) => ({ ...prev, [m.id]: number }))}
                            className={`rounded-lg px-5 py-3 text-sm font-black ${
                              selectedInnings === number
                                ? "bg-green-800 text-white"
                                : "border border-green-200 bg-green-50 text-green-900"
                            }`}
                          >
                            {number === 1 ? "1st Innings" : "2nd Innings"}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {history.length > 0 && (
                        <section className="mt-4 space-y-4">
                          <div className="overflow-hidden rounded-xl border border-green-200">
                            <div className="bg-green-800 px-4 py-3 text-sm font-black text-white">
                              BATTING SCORECARD
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[470px] text-left text-sm">
                                <thead className="bg-green-50 text-xs text-green-900">
                                  <tr>
                                    <th className="p-3">Batter</th>
                                    <th className="p-3 text-center">R</th>
                                    <th className="p-3 text-center">B</th>
                                    <th className="p-3 text-center">4s</th>
                                    <th className="p-3 text-center">6s</th>
                                    <th className="p-3 text-center">SR</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {battingRows.map(([name, stat]) => (
                                    <tr key={name} className="border-t border-green-100">
                                      <td className="p-3 font-bold text-green-900">
                                        {name}
                                        <span className="block text-xs font-normal text-gray-500">
                                          {stat.out ? "Out" : "Not out"}
                                        </span>
                                      </td>
                                      <td className="p-3 text-center font-black">{stat.runs}</td>
                                      <td className="p-3 text-center">{stat.balls}</td>
                                      <td className="p-3 text-center">{stat.fours}</td>
                                      <td className="p-3 text-center">{stat.sixes}</td>
                                      <td className="p-3 text-center">
                                        {stat.balls ? ((stat.runs * 100) / stat.balls).toFixed(1) : "0.0"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          <div className="overflow-hidden rounded-xl border border-green-200">
                            <div className="bg-green-800 px-4 py-3 text-sm font-black text-white">
                              BOWLING SCORECARD
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[400px] text-left text-sm">
                                <thead className="bg-green-50 text-xs text-green-900">
                                  <tr>
                                    <th className="p-3">Bowler</th>
                                    <th className="p-3 text-center">O</th>
                                    <th className="p-3 text-center">R</th>
                                    <th className="p-3 text-center">W</th>
                                    <th className="p-3 text-center">Economy</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {bowlingRows.map(([name, stat]) => (
                                    <tr key={name} className="border-t border-green-100">
                                      <td className="p-3 font-bold text-green-900">{name}</td>
                                      <td className="p-3 text-center">{oversText(stat.balls)}</td>
                                      <td className="p-3 text-center">{stat.runs}</td>
                                      <td className="p-3 text-center font-black">{stat.wickets}</td>
                                      <td className="p-3 text-center">
                                        {stat.balls ? ((stat.runs * 6) / stat.balls).toFixed(2) : "0.00"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {fallOfWickets.length > 0 && (
                            <div className="rounded-xl border border-green-200 bg-white p-4">
                              <h3 className="mb-3 font-black text-green-900">
                                FALL OF WICKETS
                              </h3>
                              <div className="space-y-2">
                                {fallOfWickets.map((item, index) => (
                                  <div key={`${item.player}-${index}`} className="flex flex-wrap justify-between gap-2 border-b border-green-50 pb-2 text-sm">
                                    <span className="font-semibold">{index + 1}. {item.player} ({item.type})</span>
                                    <span className="font-bold text-green-800">
                                      {item.score} runs · {item.over} overs
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </section>
                      )}

                      {commentaryItems.length > 0 && (
                        <section className="mt-4 overflow-hidden rounded-xl border border-green-200 bg-white">
                          <div className="bg-green-800 px-4 py-3 text-sm font-black text-white">
                            BALL-BY-BALL COMMENTARY
                          </div>
                          <div className="space-y-4 p-4">
                            {commentaryOvers.map((over) => (
                              <div key={over.over}>
                                <h3 className="mb-3 border-b border-green-100 pb-2 text-sm font-black text-green-900">
                                  {over.over}
                                </h3>
                                <div className="space-y-3">
                                  {over.items.map((item) => (
                                    <div key={item.id} className="flex items-start gap-3">
                                      <span className={`flex h-9 min-w-9 items-center justify-center rounded-full text-xs font-black ${
                                        item.wicket
                                          ? "bg-red-100 text-red-700"
                                          : item.boundary
                                            ? "bg-yellow-100 text-green-900"
                                            : "bg-green-100 text-green-900"
                                      }`}>
                                        {item.wicket ? "W" : item.totalRuns}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <p className={`text-sm font-bold ${
                                          item.wicket ? "text-red-700" : "text-green-950"
                                        }`}>
                                          {item.description}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500">
                                          {item.bowler} to {item.batter}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {m.playerOfMatch && (
  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
    <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
      Player of the Match
    </p>
    <p className="mt-1 text-lg font-black text-slate-900">
      🏆 {m.playerOfMatch}
    </p>
  </div>
)}
{m.result && (
                        <div className="mt-3 rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-center">
                          <p className="text-sm font-black text-green-900">
                            {m.result}
                          </p>
                          {m.winner && (
                            <p className="mt-1 text-xs font-bold text-green-800">
                              Winner: {m.winner}
                            </p>
                          )}
                        </div>
                      )}

                      {m.status === "Live" && (
                        <p className="mt-3 text-center text-xs font-bold text-red-600">
                          ● LIVE · Score automatically updates
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-green-100 bg-[#f8faf8] px-4 py-3">
                  <span className="text-xs text-gray-500">
                    {m.matchDate || "Royal Cricket Bedauli"}
                  </span>
                  <a
                    href="/matches"
                    className="rounded-lg bg-green-800 px-4 py-2 text-xs font-bold text-white hover:bg-green-900"
                  >
                    Matches
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="mt-8 rounded-2xl bg-green-900 p-5 text-center text-white">
          <p className="font-black text-yellow-300">
            ROYAL CRICKET BEDAULI
          </p>
          <p className="mt-1 text-xs text-green-100">
            Bedauli, Kapilvastu, Nepal
          </p>
          <p className="mt-3 text-xs text-green-200">
            Live Cricket Scores · Match Updates · Points Table
          </p>
        </footer>
      </div>
    </main>
  );
}
