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

  return (
    <main className="min-h-screen bg-[#f4f6f8] text-[#111827]">
      <header className="bg-[#006e4d] px-4 py-3 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <Link href="/" className="text-sm font-bold tracking-wide">
            ROYAL CRICKET BEDAULI
          </Link>
          <Link
            href="/live-score"
            className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#006e4d]"
          >
            LIVE SCORE
          </Link>
        </div>
        <div className="mx-auto mt-2 max-w-3xl">
          <h1 className="text-base font-bold leading-snug">
            {teamA} vs {teamB}, {match?.title || "Match Centre"}
          </h1>
          <p className="text-xs text-emerald-100">
            {match?.tournamentName || "Royal Cricket Bedauli"} · {match?.venue || "Bedauli"}
          </p>
        </div>
        <nav className="mx-auto mt-3 flex max-w-3xl gap-5 overflow-x-auto text-sm font-semibold">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`shrink-0 border-b-2 pb-2 ${
                tab === t.key
                  ? "border-white text-white"
                  : "border-transparent text-emerald-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <section className="mx-auto max-w-3xl space-y-3 p-4">
        <div className="rounded-xl bg-white p-4 text-center shadow-sm">
          {countdown ? (
            <>
              <div className="text-2xl font-extrabold tracking-wide text-[#111827]">
                {countdown}
              </div>
              <p className="mt-1 text-xs font-semibold text-[#b45309]">
                Match starts · {scheduleLabel}
              </p>
            </>
          ) : (
            <>
              <div className="text-sm font-bold text-[#006e4d]">
                {(match?.status || "UPCOMING").toUpperCase()}
              </div>
              <p className="mt-1 text-xs text-gray-600">{scheduleLabel}</p>
              {(match?.scoreA || match?.scoreB) && (
                <p className="mt-2 text-sm font-bold text-gray-900">
                  {teamA}: {match?.scoreA || "-"} · {teamB}: {match?.scoreB || "-"}
                </p>
              )}
              {match?.result && (
                <p className="mt-1 text-xs font-semibold text-gray-700">{match.result}</p>
              )}
            </>
          )}

          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab("scorecard")}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-800"
            >
              Scorecard
            </button>
            <button
              type="button"
              onClick={() => setTab("squads")}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-800"
            >
              Squads
            </button>
            <Link
              href="/points-table"
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-800"
            >
              Points Table
            </Link>
            <Link
              href="/matches"
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-gray-800"
            >
              Schedule
            </Link>
          </div>
        </div>

        {tab === "squads" && (
          <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-gray-900">Squads</h2>
            <p className="text-xs leading-relaxed text-gray-700">
              <strong className="text-gray-900">{teamA} Squad:</strong>{" "}
              {match?.teamASquad?.length
                ? match.teamASquad.join(", ")
                : "Squad details will be updated before toss."}
            </p>
            <p className="text-xs leading-relaxed text-gray-700">
              <strong className="text-gray-900">{teamB} Squad:</strong>{" "}
              {match?.teamBSquad?.length
                ? match.teamBSquad.join(", ")
                : "Squad details will be updated before toss."}
            </p>
          </div>
        )}

        {tab !== "squads" && (
          <div className="rounded-xl bg-white p-4 text-xs text-gray-700 shadow-sm">
            <div className="mb-2 font-bold uppercase text-gray-900">{tab}</div>
            {tab === "info" && (
              <p>
                Venue: {match?.venue || "Bedauli"} · Schedule: {scheduleLabel} · Match ID:{" "}
                {matchId || "featured"}
              </p>
            )}
            {tab === "live" && (
              <p>
                Ball-by-ball updates ke liye{" "}
                <Link href="/live-score" className="font-semibold text-[#006e4d] underline">
                  Live Score Console
                </Link>{" "}
                open karein.
              </p>
            )}
            {tab === "scorecard" && (
              <p>
                {teamA} ({match?.scoreA || "Yet to bat"}) vs {teamB} (
                {match?.scoreB || "Yet to bat"})
              </p>
            )}
            {tab === "table" && (
              <p>
                Standings ke liye{" "}
                <Link href="/points-table" className="font-semibold text-[#006e4d] underline">
                  Points Table
                </Link>{" "}
                dekhein.
              </p>
            )}
            {tab === "overs" && <p>Over-by-over summary match shuru hone par update hogi.</p>}
          </div>
        )}
      </section>
    </main>
  );
}
