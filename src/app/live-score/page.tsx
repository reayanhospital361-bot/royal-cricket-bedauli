"use client";

import { PublicNav } from "@/components/PublicShell";

import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  tournament?: string;
  venue?: string;
  matchDate?: string;
  overs?: number;
  status?: string;
  liveScore?: { runs?: number; wickets?: number; balls?: number; innings?: number };
  inningsScores?: Record<string, { runs?: number; wickets?: number; balls?: number; battingTeam?: string }>;
  currentBattingTeam?: string;
  winner?: string;
  result?: string;
};

function oversText(balls = 0) {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export default function PublicLiveScore() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => onSnapshot(collection(db, "publicMatches"), snap => {
    setMatches(snap.docs.map(d => ({ id: d.id, ...d.data() } as Match)));
    setLoading(false);
  }, error => {
    console.error(error);
    setLoading(false);
  }), []);

  const sorted = [...matches].sort((a, b) => {
    const rank = (s = "") => s === "Live" ? 0 : s === "Upcoming" ? 1 : 2;
    return rank(a.status) - rank(b.status);
  });

  return (
    <main className="min-h-screen bg-[#edf1ef] p-4 text-[#183b32] md:p-8">
      <PublicNav />
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 rounded-2xl bg-green-800 p-6 text-white">
          <h1 className="text-2xl font-black text-yellow-300">ROYAL CRICKET BEDAULI</h1>
          <p className="mt-2 text-lg font-bold">Public Live Score</p>
          <p className="text-sm text-green-100">Bedauli, Kapilvastu, Nepal</p>
        </header>
        <div className="mb-5 flex flex-wrap gap-3">
          <a className="rounded-lg bg-yellow-400 px-4 py-2 font-bold text-[#183b32]" href="/">Home</a>
          <a className="rounded-lg bg-green-800 px-4 py-2 font-bold text-white" href="/points-table">Points Table & NRR</a>
        </div>
        {loading && <p>Live matches load ho rahe hain...</p>}
        {!loading && sorted.length === 0 && <p className="rounded-xl bg-white p-6">Abhi koi match available nahi hai.</p>}
        <div className="grid gap-4">
          {sorted.map(m => {
            const s = m.liveScore || {};
            const batting = m.currentBattingTeam === "B" ? m.teamB : m.teamA;
            return (
              <article key={m.id} className="rounded-2xl border border-green-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-green-800">{m.tournament || "Friendly"}</span>
                  <span className={"rounded-full px-3 py-1 text-sm font-bold " + (m.status === "Live" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800")}>{m.status || "Upcoming"}</span>
                </div>
                <h2 className="text-xl font-black">{m.teamA} <span className="text-green-500">vs</span> {m.teamB}</h2>
                {m.status === "Upcoming" ? (
                  <p className="mt-3 text-sm text-green-800">{m.matchDate || "Date not set"} · {m.venue || "Venue not set"} · {m.overs || "-"} Overs</p>
                ) : (
                  <div className="mt-4 rounded-xl bg-[#edf1ef] p-4">
                    <p className="text-sm font-semibold text-green-700">{m.status === "Completed" ? "Match Result" : `Batting: ${batting || ""}`}</p>
                    <p className="mt-1 text-3xl font-black">{s.runs || 0}/{s.wickets || 0}</p>
                    <p className="text-sm">Overs {oversText(s.balls || 0)} / {m.overs || "-"} · Innings {s.innings || 1}</p>
                    {m.inningsScores?.["1"] && <p className="mt-2 text-sm">1st Innings: {m.inningsScores["1"].runs || 0}/{m.inningsScores["1"].wickets || 0}</p>}
                    {m.result && <p className="mt-2 font-bold text-green-900">{m.result}</p>}
                    {m.winner && <p className="font-bold">Winner: {m.winner}</p>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
