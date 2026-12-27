"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";

type TabKey = "info" | "live" | "scorecard" | "squads" | "overs" | "graphs";

type BatterRow = {
  name: string;
  runs?: number | string;
  balls?: number | string;
  fours?: number | string;
  sixes?: number | string;
  sr?: number | string;
  onStrike?: boolean;
};

type BowlerRow = {
  name: string;
  overs?: number | string;
  maidens?: number | string;
  runs?: number | string;
  wickets?: number | string;
  eco?: number | string;
  active?: boolean;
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
  endDate?: string;
  startTime?: string;
  endTime?: string;
  battingTeam?: string;
  scoreA?: string;
  scoreB?: string;
  overs?: string | number;
  crr?: string | number;
  partnership?: string;
  winProbA?: number;
  winProbB?: number;
  batters?: BatterRow[];
  bowlers?: BowlerRow[];
  commentary?: string[];
  result?: string;
};

function formatCountdown(targetIso?: string, nowMs = Date.now()): string | null {
  if (!targetIso) return null;
  const ts = Date.parse(targetIso);
  if (Number.isNaN(ts) || ts <= nowMs) return null;
  const diff = Math.floor((ts - nowMs) / 1000);
  const h = String(Math.floor(diff / 3600)).padStart(2, "0");
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  const s = String(diff % 60).padStart(2, "0");
  return `${h}h : ${m}m : ${s}s`;
}

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const matchId = params?.id ?? "";
  const [tab, setTab] = useState<TabKey>("live");
  const [match, setMatch] = useState<MatchDoc | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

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
  const countdown = useMemo(
    () => formatCountdown(match?.startDate, nowMs),
    [match?.startDate, nowMs]
  );

  const battingTeam = match?.battingTeam || teamA;
  const mainScore = match?.scoreA || "0-0";
  const oversText = match?.overs ? `(${match.overs})` : "";
  const crrText = match?.crr ?? "0.00";
  const probA = typeof match?.winProbA === "number" ? match.winProbA : 50;
  const probB = typeof match?.winProbB === "number" ? match.winProbB : 50;

  const batters: BatterRow[] = match?.batters?.length
    ? match.batters
    : [
        { name: `${teamA} Batter 1`, runs: 0, balls: 0, fours: 0, sixes: 0, sr: "0.00", onStrike: true },
        { name: `${teamA} Batter 2`, runs: 0, balls: 0, fours: 0, sixes: 0, sr: "0.00" },
      ];

  const bowlers: BowlerRow[] = match?.bowlers?.length
    ? match.bowlers
    : [{ name: `${teamB} Bowler 1`, overs: "0.0", maidens: 0, runs: 0, wickets: 0, eco: "0.00", active: true }];

  const statusLine =
    match?.result ||
    match?.statusText ||
    (countdown ? `Upcoming · Starts at ${scheduleLabel}` : `${(match?.status || "LIVE").toUpperCase()} · ${match?.venue || "Bedauli"}`);

  const tabs: { key: TabKey; label: string }[] = [
    { key: "info", label: "Info" },
    { key: "live", label: "Live" },
    { key: "scorecard", label: "Scorecard" },
    { key: "squads", label: "Squads" },
    { key: "overs", label: "Overs" },
    { key: "graphs", label: "Graphs" },
  ];

  return (
    <main className="fixed inset-0 z-40 w-screen overflow-y-auto overflow-x-hidden bg-[#f3f4f6] pb-24 text-[#111827]">
      <header className="sticky top-0 z-20 w-full bg-[#009270] !text-white shadow-sm">
        <div className="flex w-full items-center justify-between px-4 py-3">
          <Link href="/" className="text-lg font-bold leading-none !text-white !no-underline">
            ←
          </Link>
          <Link href="/" className="text-base font-extrabold tracking-tight !text-white !no-underline">
            Royal Cricket
          </Link>
          <Link
            href="/live-score"
            className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold !text-[#009270] !no-underline"
          >
            LIVE CONSOLE
          </Link>
        </div>

        <div className="flex w-full items-start justify-between gap-2 px-4 pb-2">
          <h1 className="!m-0 text-[13px] font-medium leading-snug !text-white">
            {teamA} vs {teamB}, {match?.title || "Match"}, {tournament} - Commentary
          </h1>
          <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold !text-white">
            ● Live
          </span>
        </div>

        <nav className="flex w-full gap-5 overflow-x-auto px-4 text-sm font-semibold">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`shrink-0 !bg-transparent border-b-[3px] px-0 pb-2.5 pt-1 transition ${
                tab === t.key
                  ? "border-white !text-white"
                  : "border-transparent !text-white/80"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {tab === "live" && (
        <div className="w-full">
          <section className="w-full bg-white px-4 pb-3 pt-4">
            <p className="!m-0 text-[13px] font-medium text-[#b91c1c]">{statusLine}</p>

            {countdown && !match?.scoreA ? (
              <div className="py-5 text-center">
                <div className="text-2xl font-extrabold tracking-wide text-gray-900">
                  {countdown}
                </div>
                <p className="mt-1 text-xs font-medium text-[#c27803]">
                  Match starts at {scheduleLabel}
                </p>
              </div>
            ) : (
              <div className="mt-2">
                <div className="text-sm font-bold text-gray-900">{battingTeam}</div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold tracking-tight text-gray-900">
                    {mainScore}
                  </span>
                  {oversText && (
                    <span className="text-base font-medium text-gray-500">{oversText}</span>
                  )}
                </div>
                <div className="mt-2 text-xs font-medium text-gray-600">
                  CRR <span className="font-bold text-gray-900">{crrText}</span>
                </div>
              </div>
            )}
          </section>

          <section className="flex w-full items-center justify-between gap-2 border-y border-gray-200 bg-white px-4 py-2.5 text-[11px]">
            <span className="shrink-0 text-gray-600">
              P&apos;SHIP <strong className="text-gray-900">{match?.partnership || "0(0)"}</strong>
            </span>
            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
              <span className="shrink-0 font-bold text-gray-700">
                {shortA} {probA}%
              </span>
              <div className="flex h-1.5 w-20 overflow-hidden rounded-full bg-gray-200">
                <div className="bg-[#eab308]" style={{ width: `${probA}%` }} />
                <div className="bg-[#111827]" style={{ width: `${probB}%` }} />
              </div>
              <span className="shrink-0 font-bold text-gray-700">
                {probB}% {shortB}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTab("scorecard")}
              className="shrink-0 !bg-transparent p-0 font-bold !text-[#1d4ed8]"
            >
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
              {batters.map((b, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] items-center py-2.5"
                >
                  <span className="truncate pr-2 font-semibold text-[#1d4ed8]">
                    {b.name} {b.onStrike ? "*" : ""}
                  </span>
                  <span className="text-right font-bold text-gray-900">{b.runs ?? 0}</span>
                  <span className="text-right text-gray-700">{b.balls ?? 0}</span>
                  <span className="text-right text-gray-700">{b.fours ?? 0}</span>
                  <span className="text-right text-gray-700">{b.sixes ?? 0}</span>
                  <span className="text-right text-gray-700">{b.sr ?? "0.00"}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-[1fr_32px_28px_32px_28px_46px] items-center border-b border-gray-100 pb-2 text-gray-500">
              <span className="font-medium">Bowler</span>
              <span className="text-right font-medium">O</span>
              <span className="text-right font-medium">M</span>
              <span className="text-right font-medium">R</span>
              <span className="text-right font-medium">W</span>
              <span className="text-right font-medium">ECO</span>
            </div>
            <div className="divide-y divide-gray-100">
              {bowlers.map((bw, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_32px_28px_32px_28px_46px] items-center py-2.5"
                >
                  <span className="truncate pr-2 font-semibold text-[#1d4ed8]">
                    {bw.name} {bw.active ? "*" : ""}
                  </span>
                  <span className="text-right text-gray-700">{bw.overs ?? "0.0"}</span>
                  <span className="text-right text-gray-700">{bw.maidens ?? 0}</span>
                  <span className="text-right text-gray-700">{bw.runs ?? 0}</span>
                  <span className="text-right font-bold text-gray-900">{bw.wickets ?? 0}</span>
                  <span className="text-right text-gray-700">{bw.eco ?? "0.00"}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-1.5 flex w-full gap-2.5 overflow-x-auto bg-white px-4 py-3 text-xs font-semibold text-gray-700">
            <button
              type="button"
              onClick={() => setTab("graphs")}
              className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800"
            >
              ◔ Graphs
            </button>
            <Link
              href="/records"
              className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline"
            >
              ↗ Series Stats
            </Link>
            <Link
              href="/matches"
              className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline"
            >
              ▦ Schedule
            </Link>
          </section>

          <section className="mx-3 mt-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#009270] text-xs font-extrabold text-white">
                RCB
              </div>
              <div>
                <div className="text-xs font-bold text-gray-900">Royal Cricket Bedauli</div>
                <div className="text-[11px] text-gray-500">@royalcricketbedauli</div>
              </div>
            </div>
            <div className="mt-3 space-y-2 text-xs leading-relaxed text-gray-700">
              {match?.commentary?.length ? (
                match.commentary.map((line, idx) => <p key={idx}>{line}</p>)
              ) : (
                <p>
                  {teamA} vs {teamB} live updates & ball-by-ball commentary yahan dikhegi.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === "squads" && (
        <section className="w-full bg-white px-4 py-4">
          <h2 className="border-b border-gray-100 pb-2 text-sm font-bold text-gray-900">
            Squads:
          </h2>
          <div className="mt-3 space-y-4 text-[13px] leading-relaxed text-gray-700">
            <p>
              <span className="font-bold text-gray-900">{teamA} Squad:</span>{" "}
              {match?.teamASquad?.length
                ? match.teamASquad.join(", ")
                : "Squad list will be updated before toss."}
            </p>
            <p>
              <span className="font-bold text-gray-900">{teamB} Squad:</span>{" "}
              {match?.teamBSquad?.length
                ? match.teamBSquad.join(", ")
                : "Squad list will be updated before toss."}
            </p>
          </div>
        </section>
      )}

      {tab === "info" && (
        <section className="w-full divide-y divide-gray-100 bg-white px-4 py-2 text-sm">
          <div className="flex justify-between py-3">
            <span className="text-gray-500">Match</span>
            <span className="font-medium text-gray-900">{teamA} vs {teamB}</span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-gray-500">Series</span>
            <span className="font-medium text-gray-900">{tournament}</span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-gray-500">Schedule</span>
            <span className="font-medium text-gray-900">{scheduleLabel}</span>
          </div>
          <div className="flex justify-between py-3">
            <span className="text-gray-500">Venue</span>
            <span className="font-medium text-gray-900">{match?.venue || "Bedauli"}</span>
          </div>
        </section>
      )}

      {tab === "scorecard" && (
        <section className="w-full bg-white px-4 py-5 text-sm text-gray-700">
          <div className="space-y-2 border-b border-gray-200 pb-4">
            <div className="flex justify-between font-bold text-gray-900">
              <span>{teamA}</span>
              <span>{match?.scoreA || "Yet to bat"}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900">
              <span>{teamB}</span>
              <span>{match?.scoreB || "Yet to bat"}</span>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">
            Live scoring ke liye{" "}
            <Link href="/live-score" className="font-semibold text-[#009270] underline">
              Live Score Console
            </Link>{" "}
            open karein.
          </p>
        </section>
      )}

      {(tab === "overs" || tab === "graphs") && (
        <section className="w-full bg-white px-4 py-8 text-center text-sm text-gray-600">
          {tab === "overs"
            ? "Over-by-over summary match shuru hone par yahan update hogi."
            : "Manhattan & Worm graphs live scoring data ke saath yahan dikhengi."}
        </section>
      )}

      <footer className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around border-t border-gray-200 bg-white py-2 text-[11px] font-medium text-gray-600">
        <Link href="/" className="flex flex-col items-center !text-gray-600 !no-underline">
          <span>🏠</span>
          <span>Home</span>
        </Link>
        <Link href="/matches" className="flex flex-col items-center font-bold !text-[#009270] !no-underline">
          <span>🏏</span>
          <span>Matches</span>
        </Link>
        <Link href="/tournament-center" className="flex flex-col items-center !text-gray-600 !no-underline">
          <span>🏆</span>
          <span>Series</span>
        </Link>
        <Link href="/videos" className="flex flex-col items-center !text-gray-600 !no-underline">
          <span>▶</span>
          <span>Videos</span>
        </Link>
        <Link href="/news" className="flex flex-col items-center !text-gray-600 !no-underline">
          <span>📰</span>
          <span>News</span>
        </Link>
      </footer>
    </main>
  );
}
