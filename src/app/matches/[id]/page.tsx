"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";

type TabKey = "info" | "live" | "scorecard" | "squads" | "overs" | "graphs";

type BallRecord = {
  innings?: number;
  striker?: string;
  bowler?: string;
  runs?: number;
  extraRuns?: number;
  extraType?: string;
  isWicket?: boolean;
  bowlerWicket?: boolean;
  isLegal?: boolean;
  commentary?: string;
};

type InningsSummary = {
  team?: string;
  runs?: number;
  wickets?: number;
  balls?: number;
};

type MatchDoc = {
  id?: string;
  title?: string;
  tournamentName?: string;
  teamA?: string;
  teamB?: string;
  teamASquad?: string[];
  teamBSquad?: string[];
  venue?: string;
  status?: string;
  statusText?: string;
  matchDate?: string;
  startDate?: string;
  currentBattingTeam?: string;
  innings?: number;
  runs?: number;
  wickets?: number;
  balls?: number;
  overs?: number;
  firstInnings?: InningsSummary;
  striker?: string;
  nonStriker?: string;
  bowler?: string;
  scoreHistory?: BallRecord[];
  result?: string;
};

function ballsToOvers(balls = 0): string {
  const b = Math.max(0, Number(balls) || 0);
  return `${Math.floor(b / 6)}.${b % 6}`;
}

function calcRunRate(runs = 0, balls = 0): string {
  if (!balls) return "0.00";
  return ((runs * 6) / balls).toFixed(2);
}

function summarizeInnings(
  allBalls: BallRecord[],
  innNo: number,
  fallback?: { runs?: number; wickets?: number; balls?: number }
) {
  const ballsArr = allBalls.filter((b) => (b.innings || 1) === innNo);
  const histRuns = ballsArr.reduce(
    (sum, b) => sum + Number(b.runs || 0) + Number(b.extraRuns || 0),
    0
  );
  const histWkts = ballsArr.filter((b) => b.isWicket || b.bowlerWicket).length;
  const histLegalBalls = ballsArr.filter(
    (b) => b.isLegal !== false && b.extraType !== "WD" && b.extraType !== "NB"
  ).length;

  const runs = histRuns || Number(fallback?.runs || 0);
  const wickets = histWkts || Number(fallback?.wickets || 0);
  const balls = histLegalBalls || Number(fallback?.balls || 0);

  return {
    runs,
    wickets,
    balls,
    overs: ballsToOvers(balls),
    crr: calcRunRate(runs, balls),
    hasData: ballsArr.length > 0 || runs > 0 || balls > 0,
  };
}

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const matchId = params?.id ?? "";
  const [tab, setTab] = useState<TabKey>("live");
  const [scorecardInn, setScorecardInn] = useState<number>(1);
  const [match, setMatch] = useState<MatchDoc | null>(null);

  useEffect(() => {
    if (!matchId) return;
    const unsub = onSnapshot(
      doc(db, "matches", matchId),
      (snap) => {
        if (snap.exists()) {
          setMatch({ id: snap.id, ...(snap.data() as MatchDoc) });
        }
      },
      () => {}
    );
    return () => unsub();
  }, [matchId]);

  const teamA = match?.teamA || "Royal Cricket Bedauli";
  const teamB = match?.teamB || "Bhaskunda";
  const shortA = teamA.slice(0, 3).toUpperCase();
  const shortB = teamB.slice(0, 3).toUpperCase();
  const tournament = match?.tournamentName || "Royal Cricket Bedauli";
  const scheduleLabel = formatTournamentSchedule(match ?? {});

  const currentInnings = Number(match?.innings || 1);
  const allHistory = useMemo(() => match?.scoreHistory || [], [match?.scoreHistory]);

  const inn1Team =
    match?.firstInnings?.team ||
    (currentInnings === 2
      ? match?.currentBattingTeam === "B"
        ? teamA
        : teamB
      : match?.currentBattingTeam === "B"
      ? teamB
      : teamA);
  const inn2Team = inn1Team === teamA ? teamB : teamA;

  const inn1 = useMemo(
    () =>
      summarizeInnings(
        allHistory,
        1,
        match?.firstInnings || (currentInnings === 1 ? match ?? undefined : undefined)
      ),
    [allHistory, match, currentInnings]
  );

  const inn2 = useMemo(
    () =>
      summarizeInnings(
        allHistory,
        2,
        currentInnings === 2 ? match ?? undefined : undefined
      ),
    [allHistory, match, currentInnings]
  );

  const activeInnNo = inn2.hasData || currentInnings === 2 ? 2 : 1;
  const activeHistory = useMemo(
    () => allHistory.filter((b) => (b.innings || 1) === (tab === "scorecard" ? scorecardInn : activeInnNo)),
    [allHistory, tab, scorecardInn, activeInnNo]
  );

  const { batters, bowlers } = useMemo(() => {
    const batMap: Record<string, { name: string; runs: number; balls: number; fours: number; sixes: number }> = {};
    const bowlMap: Record<string, { name: string; balls: number; runs: number; wickets: number }> = {};

    for (const ball of activeHistory) {
      const bName = ball.striker || "Batter";
      const bwName = ball.bowler || "Bowler";
      const r = Number(ball.runs || 0);
      const ex = Number(ball.extraRuns || 0);
      const legal = ball.isLegal !== false && ball.extraType !== "WD" && ball.extraType !== "NB";

      if (!batMap[bName]) batMap[bName] = { name: bName, runs: 0, balls: 0, fours: 0, sixes: 0 };
      if (ball.extraType !== "WD") {
        batMap[bName].runs += r;
        if (legal || ball.extraType === "NB") batMap[bName].balls += 1;
        if (r === 4) batMap[bName].fours += 1;
        if (r === 6) batMap[bName].sixes += 1;
      }

      if (!bowlMap[bwName]) bowlMap[bwName] = { name: bwName, balls: 0, runs: 0, wickets: 0 };
      if (legal) bowlMap[bwName].balls += 1;
      bowlMap[bwName].runs += r + ex;
      if (ball.bowlerWicket || ball.isWicket) bowlMap[bwName].wickets += 1;
    }

    const batList = Object.values(batMap).map((b) => ({
      ...b,
      sr: b.balls ? ((b.runs * 100) / b.balls).toFixed(2) : "0.00",
      onStrike: match?.striker ? b.name === match.striker : false,
    }));

    const bowlList = Object.values(bowlMap).map((bw) => ({
      ...bw,
      overs: ballsToOvers(bw.balls),
      eco: calcRunRate(bw.runs, bw.balls),
      active: match?.bowler ? bw.name === match.bowler : false,
    }));

    return { batters: batList, bowlers: bowlList };
  }, [activeHistory, match?.striker, match?.bowler]);

  const statusLine =
    match?.result ||
    match?.statusText ||
    `${(match?.status || "UPCOMING").toUpperCase()} · ${match?.venue || "Bedauli"}`;

  const tabs: { key: TabKey; label: string }[] = [
    { key: "info", label: "Info" },
    { key: "live", label: "Live" },
    { key: "scorecard", label: "Scorecard" },
    { key: "squads", label: "Squads" },
    { key: "overs", label: "Overs" },
    { key: "graphs", label: "Graphs" },
  ];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        maxWidth: "100vw",
        margin: 0,
        padding: "0 0 84px 0",
        zIndex: 9999,
      }}
      className="overflow-y-auto overflow-x-hidden bg-[#f3f4f6] text-[#111827]"
    >
      <header className="sticky top-0 z-20 w-full bg-[#009270] !text-white shadow-sm">
        <div className="flex w-full items-center justify-between px-4 py-3">
          <Link href="/" className="text-lg font-bold leading-none !text-white !no
-underline">←</Link>
          <Link href="/" className="text-base font-extrabold tracking-tight !text-white !no-underline">Royal Cricket</Link>
          <Link href="/live-score" className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold !text-[#009270] !no-underline">LIVE CONSOLE</Link>
        </div>
        <div className="flex w-full items-start justify-between gap-2 px-4 pb-2">
          <h1 className="!m-0 text-[13px] font-medium leading-snug !text-white">
            {teamA} vs {teamB}, {match?.title || "Match"}, {tournament} - Commentary
          </h1>
          <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold !text-white">● Live</span>
        </div>
        <nav className="flex w-full gap-5 overflow-x-auto px-4 text-sm font-semibold">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`shrink-0 !bg-transparent border-b-[3px] px-0 pb-2.5 pt-1 ${
                tab === t.key ? "border-white !text-white" : "border-transparent !text-white/80"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {tab === "live" && (
        <div className="w-full">
          <section className="w-full bg-white px-4 pb-4 pt-4">
            <p className="!m-0 text-[13px] font-medium text-[#b91c1c]">{statusLine}</p>

            {/* 1st Innings Full Score + CRR */}
            <div className="mt-3 flex items-baseline justify-between gap-2 border-b border-gray-100 pb-2.5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-gray-500">
                  1st Innings · {inn1Team}
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-gray-900">
                    {inn1.runs}-{inn1.wickets}
                  </span>
                  <span className="text-sm font-medium text-gray-500">({inn1.overs} ov)</span>
                </div>
              </div>
              <div className="text-right text-xs text-gray-600">
                CRR <span className="font-bold text-gray-900">{inn1.crr}</span>
              </div>
            </div>

            {/* 2nd Innings Full Score + CRR */}
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-gray-500">
                  2nd Innings · {inn2Team}
                </div>
                {inn2.hasData ? (
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-gray-900">
                      {inn2.runs}-{inn2.wickets}
                    </span>
                    <span className="text-sm font-medium text-gray-500">({inn2.overs} ov)</span>
                  </div>
                ) : (
                  <div className="mt-0.5 text-sm font-semibold text-gray-400">Yet to bat</div>
                )}
              </div>
              <div className="text-right text-xs text-gray-600">
                CRR <span className="font-bold text-gray-900">{inn2.crr}</span>
                {match?.overs ? (
                  <div className="text-[11px] text-gray-400">Max {match.overs} Ov</div>
                ) : null}
              </div>
            </div>
          </section>

          <section className="flex w-full items-center justify-between gap-2 border-y border-gray-200 bg-white px-4 py-2.5 text-[11px]">
            <span className="shrink-0 text-gray-600">
              INNINGS <strong className="text-gray-900">{activeInnNo}</strong>
            </span>
            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
              <span className="shrink-0 font-bold text-gray-700">{shortA}</span>
              <div className="flex h-1.5 w-20 overflow-hidden rounded-full bg-gray-200">
                <div className="w-1/2 bg-[#eab308]" />
                <div className="w-1/2 bg-[#111827]" />
              </div>
              <span className="shrink-0 font-bold text-gray-700">{shortB}</span>
            </div>
            <button type="button" onClick={() => setTab("scorecard")} className="shrink-0 !bg-transparent p-0 font-bold !text-[#1d4ed8]">
              More
            </button>
          </section>

          <section className="w-full bg-white px-4 py-3 text-xs">
            <div className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] items-center border-b border-gray-100 pb-2 text-gray-500">
              <span className="font-medium">Batter</span>
              <span className="text-right font-medium">R</span>
              <span className="text-right font-medium">B</span>
              <span className="text-right font-medium">4s</span>
              <span className="text-right font-medium">6s</span>
              <span className="text-right font-medium">SR</span>
            </div>
            <div className="divide-y divide-gray-100">
              {batters.length ? batters.slice(-2).map((b, i) => (
                <div key={i} className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] items-center py-2.5">
                  <span className="truncate pr-2 font-semibold text-[#1d4ed8]">{b.name}{b.onStrike ? " *" : ""}</span>
                  <span className="text-right font-bold text-gray-900">{b.runs}</span>
                  <span className="text-right text-gray-700">{b.balls}</span>
                  <span className="text-right text-gray-700">{b.fours}</span>
                  <span className="text-right text-gray-700">{b.sixes}</span>
                  <span className="text-right text-gray-700">{b.sr}</span>
                </div>
              )) : (
                <p className="py-2.5 text-gray-500">Live batting stats match shuru hone par yahan aayenge.</p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-[1fr_36px_32px_28px_46px] items-center border-b border-gray-100 pb-2 text-gray-500">
              <span className="font-medium">Bowler</span>
              <span className="text-right font-medium">O</span>
              <span className="text-right font-medium">R</span>
              <span className="text-right font-medium">W</span>
              <span className="text-right font-medium">ECO</span>
            </div>
            <div className="divide-y divide-gray-100">
              {bowlers.length ? bowlers.slice(-2).map((bw, i) => (
                <div key={i} className="grid grid-cols-[1fr_36px_32px_28px_46px] items-center py-2.5">
                  <span className="truncate pr-2 font-semibold text-[#1d4ed8]">{bw.name}{bw.active ? " *" : ""}</span>
                  <span className="text-right text-gray-700">{bw.overs}</span>
                  <span className="text-right text-gray-700">{bw.runs}</span>
                  <span className="text-right font-bold text-gray-900">{bw.wickets}</span>
                  <span className="text-right text-gray-700">{bw.eco}</span>
                </div>
              )) : (
                <p className="py-2.5 text-gray-500">Live bowling stats match shuru hone par yahan aayenge.</p>
              )}
            </div>
          </section>

          <section className="mt-1.5 flex w-full gap-2.5 overflow-x-auto bg-white px-4 py-3 text-xs font-semibold text-gray-700">
            <button type="button" onClick={() => setTab("graphs")} className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800">◔ Graphs</button>
            <Link href="/records" className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline">↗ Series Stats</Link>
            <Link href="/matches" className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline">▦ Schedule</Link>
          </section>
        </div>
      )}

      {tab === "scorecard" && (
        <section className="w-full bg-white px-4 py-3 text-xs">
          <div className="mb-3 flex gap-2">
            <button
              type="button"
              onClick={() => setScorecardInn(1)}
              className={`rounded-md px-3 py-1.5 font-bold ${
                scorecardInn === 1 ? "bg-[#009270] !text-white" : "bg-gray-100 !text-gray-700"
              }`}
            >
              1st Inn: {inn1.runs}-{inn1.wickets} ({inn1.overs})
            </button>
            <button
              type="button"
              onClick={() => setScorecardInn(2)}
              className={`rounded-md px-3 py-1.5 font-bold ${
                scorecardInn === 2 ? "bg-[#009270] !text-white" : "bg-gray-100 !text-gray-700"
              }`}
            >
              2nd Inn: {inn2.hasData ? `${inn2.runs}-${inn2.wickets} (${inn2.overs})` : "Yet to bat"}
            </button>
          </div>
          <div className="mb-2 text-[11px] text-gray-600">
            CRR: <strong className="text-gray-900">{scorecardInn === 1 ? inn1.crr : inn2.crr}</strong>
          </div>
          {batters.map((b, i) => (
            <div key={i} className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] border-b border-gray-100 py-2">
              <span className="truncate pr-2 font-semibold text-[#1d4ed8]">{b.name}</span>
              <span className="text-right font-bold">{b.runs}</span>
              <span className="text-right">{b.balls}</span>
              <span className="text-right">{b.fours}</span>
              <span className="text-right">{b.sixes}</span>
              <span className="text-right">{b.sr}</span>
            </div>
          ))}
        </section>
      )}

      {tab === "squads" && (
        <section className="w-full bg-white px-4 py-4 text-[13px] leading-relaxed text-gray-700">
          <p className="mb-3"><strong className="text-gray-900">{teamA}:</strong> {match?.teamASquad?.length ? match.teamASquad.join(", ") : "Updated before toss."}</p>
          <p><strong className="text-gray-900">{teamB}:</strong> {match?.teamBSquad?.length ? match.teamBSquad.join(", ") : "Updated before toss."}</p>
        </section>
      )}

      {tab === "info" && (
        <section className="w-full divide-y divide-gray-100 bg-white px-4 py-2 text-sm">
          <div className="flex justify-between py-3"><span className="text-gray-500">Match</span><span className="font-medium">{teamA} vs {teamB}</span></div>
          <div className="flex justify-between py-3"><span className="text-gray-500">Series</span><span className="font-medium">{tournament}</span></div>
          <div className="flex justify-between py-3"><span className="text-gray-500">Schedule</span><span className="font-medium">{scheduleLabel}</span></div>
          <div className="flex justify-between py-3"><span className="text-gray-500">Venue</span><span className="font-medium">{match?.venue || "Bedauli"}</span></div>
        </section>
      )}

      {(tab === "overs" || tab === "graphs") && (
        <section className="w-full bg-white px-4 py-8 text-center text-sm text-gray-600">
          {tab === "overs"
            ? `1st Inn: ${inn1.overs} ov (CRR ${inn1.crr}) · 2nd Inn: ${inn2.overs} ov (CRR ${inn2.crr})`
            : "Graphs live scoring data ke saath update hongi."}
        </section>
      )}

      <footer className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-gray-200 bg-white py-2 text-[11px] font-medium text-gray-600">
        <Link href="/" className="flex flex-col items-center !text-gray-600 !no-underline"><span>🏠</span><span>Home</span></Link>
        <Link href="/matches" className="flex flex-col items-center font-bold !text-[#009270] !no-underline"><span>🏏</span><span>Matches</span></Link>
        <Link href="/tournament-center" className="flex flex-col items-center !text-gray-600 !no-underline"><span>🏆</span><span>Series</span></Link>
        <Link href="/videos" className="flex flex-col items-center !text-gray-600 !no-underline"><span>▶</span><span>Videos</span></Link>
        <Link href="/news" className="flex flex-col items-center !text-gray-600 !no-underline"><span>📰</span><span>News</span></Link>
      </footer>
    </div>
  );
}
