"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";

type TabKey = "info" | "live" | "scorecard" | "squads" | "table" | "overs";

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
  matchDate?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  scoreA?: string;
  scoreB?: string;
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
    let active = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "matches", matchId));
        if (active && snap.exists()) {
          setMatch({ id: snap.id, ...(snap.data() as MatchDoc) });
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, [matchId]);

  const teamA = match?.teamA || "Royal Cricket Bedauli";
  const teamB = match?.teamB || "Bhaskunda";
  const tournament = match?.tournamentName || "Royal Cricket Bedauli";
  const scheduleLabel = formatTournamentSchedule(match ?? {});
  const countdown = useMemo(
    () => formatCountdown(match?.startDate, nowMs),
    [match?.startDate, nowMs]
  );

  const tabs: { key: TabKey; label: string }[] = [
    { key: "info", label: "Info" },
    { key: "live", label: "Live" },
    { key: "scorecard", label: "Scorecard" },
    { key: "squads", label: "Squads" },
    { key: "table", label: "Points Table" },
    { key: "overs", label: "Overs" },
  ];

  const squadsBlock = (
    <div className="bg-white px-4 py-4">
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
    </div>
  );

  return (
    <main className="min-h-screen bg-white pb-20 text-[#111827]">
      {/* Top Cricbuzz-style Green Header */}
      <header className="sticky top-0 z-20 bg-[#009270] text-white shadow-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/" className="text-lg font-bold leading-none">
            ←
          </Link>
          <Link href="/" className="text-base font-extrabold tracking-tight">
            Royal Cricket
          </Link>
          <Link
            href="/live-score"
            className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#009270]"
          >
            LIVE SCORE
          </Link>
        </div>

        <div className="px-4 pb-2">
          <h1 className="text-[13px] font-medium leading-snug text-white/95">
            {teamA} vs {teamB}, {match?.title || "Match"}, {tournament} - Commentary
          </h1>
        </div>

        <nav className="flex gap-6 overflow-x-auto px-4 text-sm font-semibold no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`shrink-0 border-b-[3px] pb-2.5 pt-1 transition ${
                tab === t.key
                  ? "border-white text-white"
                  : "border-transparent text-white/80"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Live Tab: Countdown + Chips + Squads (Full Width) */}
      {tab === "live" && (
        <div>
          <section className="border-b border-gray-200 px-4 py-6 text-center">
            {countdown ? (
              <>
                <div className="text-2xl font-extrabold tracking-wide text-gray-900">
                  {countdown}
                </div>
                <p className="mt-3 text-sm font-medium text-[#c27803]">
                  Match starts at {scheduleLabel}
                </p>
              </>
            ) : (
              <>
                <div className="text-xl font-extrabold tracking-wide text-gray-900">
                  {(match?.status || "UPCOMING").toUpperCase()}
                </div>
                <p className="mt-2 text-sm font-medium text-[#c27803]">
                  {scheduleLabel} · {match?.venue || "Bedauli"}
                </p>
                {(match?.scoreA || match?.scoreB) && (
                  <p className="mt-3 text-sm font-bold text-gray-900">
                    {teamA}: {match?.scoreA || "-"} &nbsp;|&nbsp; {teamB}: {match?.scoreB || "-"}
                  </p>
                )}
                {match?.result && (
                  <p className="mt-1 text-xs font-semibold text-[#009270]">{match.result}</p>
                )}
              </>
            )}
          </section>

          {/* Horizontal Quick Action Chips */}
          <section className="flex gap-2.5 overflow-x-auto border-b-4 border-gray-100 bg-white px-4 py-3 text-xs font-semibold text-gray-700">
            <Link
              href="/records"
              className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2"
            >
              ↗ Series Stats
            </Link>
            <button
              type="button"
              onClick={() => setTab("scorecard")}
              className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2"
            >
              ▤ Scorecard
            </button>
            <Link
              href="/points-table"
              className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2"
            >
              ⊞ Table
            </Link>
            <Link
              href="/matches"
              className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2"
            >
              ▦ Schedule
            </Link>
          </section>

          {squadsBlock}
        </div>
      )}

      {tab === "squads" && squadsBlock}

      {tab === "info" && (
        <section className="divide-y divide-gray-100 px-4 py-2 text-sm">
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
        <section className="px-4 py-5 text-sm text-gray-700">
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
            Full ball-by-ball scorecard ke liye{" "}
            <Link href="/live-score" className="font-semibold text-[#009270] underline">
              Live Score
            </Link>{" "}
            open karein.
          </p>
        </section>
      )}

      {tab === "table" && (
        <section className="px-4 py-6 text-center text-sm text-gray-700">
          <p>Tournament standings dekhne ke liye Points Table par jayein.</p>
          <Link
            href="/points-table"
            className="mt-3 inline-block rounded-md bg-[#009270] px-4 py-2 text-xs font-bold text-white"
          >
            Open Points Table
          </Link>
        </section>
      )}

      {tab === "overs" && (
        <section className="px-4 py-6 text-center text-sm text-gray-600">
          Over-by-over summary match shuru hone par yahan dikhegi.
        </section>
      )}

      {/* Sticky Bottom Navigation */}
      <footer className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around border-t border-gray-200 bg-white py-2 text-[11px] font-medium text-gray-600">
        <Link href="/" className="flex flex-col items-center">
          <span>🏠</span>
          <span>Home</span>
        </Link>
        <Link href="/matches" className="flex flex-col items-center font-bold text-[#009270]">
          <span>🏏</span>
          <span>Matches</span>
        </Link>
        <Link href="/tournament-center" className="flex flex-col items-center">
          <span>🏆</span>
          <span>Series</span>
        </Link>
        <Link href="/videos" className="flex flex-col items-center">
          <span>▶</span>
          <span>Videos</span>
        </Link>
        <Link href="/news" className="flex flex-col items-center">
          <span>📰</span>
          <span>News</span>
        </Link>
      </footer>
    </main>
  );
}
