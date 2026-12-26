"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type TeamItem = {
  id: string;
  name: string;
  shortName: string;
  group: string;
  captain?: string;
};

type TournamentDoc = {
  id: string;
  name: string;
  banner?: string;
  logo?: string;
  city?: string;
  ground?: string;
  venue?: string;
  organiserName?: string;
  organiserNumber?: string;
  startDate?: string;
  endDate?: string;
  category?: string;
  ballType?: string;
  pitchType?: string;
  matchType?: string;
  format?: string;
  overs?: number;
  prizePool?: string;
  status?: string;
  teams?: TeamItem[];
  createdAt?: number;
};

type MatchDoc = {
  id: string;
  tournamentId?: string;
  tournamentName?: string;
  teamA: string;
  teamB: string;
  groupName?: string;
  round?: string;
  date?: string;
  time?: string;
  status?: string;
  result?: string;
};

export default function PublicTournamentsPage() {
  const [tournaments, setTournaments] = useState<TournamentDoc[]>([]);
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "teams" | "fixtures" | "points">("overview");

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "tournaments"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as TournamentDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setTournaments(list);
      if (!selectedId && list.length > 0) {
        const live = list.find((t) => t.status === "Live") || list[0];
        setSelectedId(live.id);
      }
    });
    const u2 = onSnapshot(collection(db, "publicMatches"), (snap) => {
      setMatches(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MatchDoc));
    });
    return () => {
      u1();
      u2();
    };
  }, [selectedId]);

  const current = useMemo(
    () => tournaments.find((t) => t.id === selectedId) || null,
    [tournaments, selectedId]
  );

  const tTeams = current?.teams || [];

  const tMatches = useMemo(() => {
    if (!current) return [];
    return matches.filter(
      (m) =>
        m.tournamentId === current.id ||
        (m.tournamentName && m.tournamentName === current.name)
    );
  }, [matches, current]);

  const pointsByGroup = useMemo(() => {
    const groups: Record<
      string,
      { name: string; p: number; w: number; l: number; t: number; pts: number }[]
    > = {};
    tTeams.forEach((team) => {
      const g = team.group || "Group A";
      if (!groups[g]) groups[g] = [];
      groups[g].push({ name: team.name, p: 0, w: 0, l: 0, t: 0, pts: 0 });
    });
    tMatches
      .filter((m) => m.status === "Completed")
      .forEach((m) => {
        const res = (m.result || "").toLowerCase();
        Object.values(groups).forEach((rows) => {
          const rowA = rows.find((r) => r.name === m.teamA);
          const rowB = rows.find((r) => r.name === m.teamB);
          if (!rowA && !rowB) return;
          if (rowA) rowA.p += 1;
          if (rowB) rowB.p += 1;
          if (res.includes("tie") || res.includes("draw")) {
            if (rowA) { rowA.t += 1; rowA.pts += 1; }
            if (rowB) { rowB.t += 1; rowB.pts += 1; }
          } else if (m.teamA && res.includes(m.teamA.toLowerCase()) && res.includes("won")) {
            if (rowA) { rowA.w += 1; rowA.pts += 2; }
            if (rowB) rowB.l += 1;
          } else if (m.teamB && res.includes(m.teamB.toLowerCase()) && res.includes("won")) {
            if (rowB) { rowB.w += 1; rowB.pts += 2; }
            if (rowA) rowA.l += 1;
          }
        });
      });
    Object.keys(groups).forEach((g) => {
      groups[g].sort((a, b) => b.pts - a.pts || b.w - a.w);
    });
    return groups;
  }, [tTeams, tMatches]);

  return (
    <main className="min-h-screen bg-[#0f1419] pb-16 text-white">
      {/* Top Green Cricbuzz-style Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-yellow-200">
            ROYAL CRICKET BEDAULI
          </p>
          <h1 className="text-base font-black text-white">🏆 Tournaments & Series</h1>
        </div>
        <Link
          href="/live-score"
          className="rounded-full bg-white px-3.5 py-1.5 text-xs font-black text-[#009270] shadow"
        >
          Live Score
        </Link>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        {/* Horizontal Tournament Switcher */}
        {tournaments.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {tournaments.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedId === t.id
                    ? "border-[#26a69a] bg-[#26a69a] text-white"
                    : "border-zinc-700 bg-zinc-900 text-zinc-300"
                }`}
              >
                {t.status === "Live" ? "🔴 " : ""}
                {t.name}
              </button>
            ))}
          </div>
        )}

        {!current ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center text-sm text-zinc-400">
            Abhi koi tournament live nahi hai.
          </div>
        ) : (
          <>
            {/* Hero Banner + Logo Card */}
            <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#161b22] shadow-xl">
              <div className="relative h-44 w-full bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b]">
                {current.banner ? (
                  <img
                    src={current.banner}
                    alt={current.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl opacity-25">
                    🏏
                  </div>
                )}
                <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-black uppercase text-emerald-300 backdrop-blur">
                  {current.status || "Live"}
                </span>
              </div>

              <div className="px-4 pb-4">
                <div className="-mt-10 flex items-end gap-3">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#161b22] bg-white text-3xl text-zinc-700 shadow-lg">
                    {current.logo ? (
                      <img src={current.logo} alt="Logo" className="h-full w-full object-cover" />
                    ) : (
                      "🏆"
                    )}
                  </div>
                  <div className="pb-1">
                    <h2 className="text-lg font-black leading-tight text-white">
                      {current.name}
                    </h2>
                    <p className="text-xs font-medium text-zinc-400">
                      📍 {current.ground || current.venue || "Bedauli Ground"}
                      {current.city ? `, ${current.city}` : ""}
                    </p>
                  </div>
                </div>

                {/* Pills: Category, Ball, Pitch, Match Type */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {current.category && (
                    <span className="rounded-full bg-[#26a69a]/20 px-2.5 py-1 text-[11px] font-bold text-[#4db6ac]">
                      {current.category}
                    </span>
                  )}
                  {current.ballType && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                      🎾 {current.ballType} Ball
                    </span>
                  )}
                  {current.pitchType && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                      Pitch: {current.pitchType}
                    </span>
                  )}
                  {(current.matchType || current.format) && (
                    <span className="rounded-full bg-blue-500/15 px-2.5 py-1 text-[11px] font-bold text-blue-300">
                      {current.matchType || current.format}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Tabs */}
            <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-zinc-800 bg-[#161b22] p-1.5">
              {[
                { id: "overview", label: "Info" },
                { id: "teams", label: `Teams (${tTeams.length})` },
                { id: "fixtures", label: `Matches (${tMatches.length})` },
                { id: "points", label: "Points" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`rounded-xl py-2 text-xs font-black transition ${
                    activeTab === tab.id
                      ? "bg-[#009270] text-white shadow"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB: OVERVIEW */}
            {activeTab === "overview" && (
              <section className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-[#161b22] px-4 text-sm">
                <div className="flex justify-between py-3">
                  <span className="text-zinc-400">Tournament Dates</span>
                  <span className="font-bold text-white">
                    {current.startDate || "TBA"} {current.endDate ? `to ${current.endDate}` : ""}
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-zinc-400">City & Ground</span>
                  <span className="text-right font-bold text-white">
                    {current.ground || current.venue || "TBA"}
                    {current.city ? `, ${current.city}` : ""}
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-zinc-400">Organiser</span>
                  <span className="font-bold text-white">
                    {current.organiserName || "Royal Cricket Bedauli"}
                  </span>
                </div>
                {current.organiserNumber && (
                  <div className="flex justify-between py-3">
                    <span className="text-zinc-400">Contact</span>
                    <a
                      href={`tel:${current.organiserNumber}`}
                      className="font-bold text-[#4db6ac] hover:underline"
                    >
                      📞 {current.organiserNumber}
                    </a>
                  </div>
                )}
                {current.prizePool && (
                  <div className="flex justify-between py-3">
                    <span className="text-zinc-400">Prize Pool</span>
                    <span className="font-bold text-yellow-300">{current.prizePool}</span>
                  </div>
                )}
              </section>
            )}

            {/* TAB: TEAMS */}
            {activeTab === "teams" && (
              <section className="grid gap-2.5 sm:grid-cols-2">
                {tTeams.length === 0 ? (
                  <p className="rounded-2xl border border-zinc-800 bg-[#161b22] p-4 text-xs text-zinc-400">
                    Teams jald hi announce hongi.
                  </p>
                ) : (
                  tTeams.map((team) => (
                    <div
                      key={team.id}
                      className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-[#161b22] p-3"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-xs font-black text-emerald-300">
                        {team.shortName}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{team.name}</p>
                        <p className="text-[11px] text-zinc-400">{team.group}</p>
                      </div>
                    </div>
                  ))
                )}
              </section>
            )}

            {/* TAB: FIXTURES */}
            {activeTab === "fixtures" && (
              <section className="space-y-2.5">
                {tMatches.length === 0 ? (
                  <p className="rounded-2xl border border-zinc-800 bg-[#161b22] p-4 text-xs text-zinc-400">
                    Abhi koi match schedule nahi hai.
                  </p>
                ) : (
                  tMatches.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-[#161b22] p-3.5"
                    >
                      <div>
                        <p className="text-[10px] font-bold uppercase text-yellow-300">
                          {m.round || "Match"} · {m.groupName || "Open"} · {m.status || "Upcoming"}
                        </p>
                        <p className="mt-0.5 text-sm font-black text-white">
                          {m.teamA} <span className="text-zinc-500">vs</span> {m.teamB}
                        </p>
                        {m.result && (
                          <p className="mt-0.5 text-xs font-semibold text-emerald-400">{m.result}</p>
                        )}
                      </div>
                      <Link
                        href="/live-score"
                        className="shrink-0 rounded-lg bg-[#009270] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Scorecard
                      </Link>
                    </div>
                  ))
                )}
              </section>
            )}

            {/* TAB: POINTS TABLE */}
            {activeTab === "points" && (
              <section className="space-y-3">
                {Object.keys(pointsByGroup).length === 0 ? (
                  <p className="rounded-2xl border border-zinc-800 bg-[#161b22] p-4 text-xs text-zinc-400">
                    Points table abhi available nahi hai.
                  </p>
                ) : (
                  Object.entries(pointsByGroup).map(([gName, rows]) => (
                    <div
                      key={gName}
                      className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#161b22]"
                    >
                      <div className="bg-zinc-800/80 px-3.5 py-2 text-xs font-black uppercase text-emerald-300">
                        {gName}
                      </div>
                      <table className="w-full text-left text-xs">
                        <thead className="bg-zinc-900/80 text-zinc-400">
                          <tr>
                            <th className="px-3 py-2">Team</th>
                            <th className="px-2 py-2 text-center">P</th>
                            <th className="px-2 py-2 text-center">W</th>
                            <th className="px-2 py-2 text-center">L</th>
                            <th className="px-2 py-2 text-center">T</th>
                            <th className="px-3 py-2 text-right">Pts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                          {rows.map((r, idx) => (
                            <tr key={r.name} className={idx < 2 ? "bg-emerald-950/25" : ""}>
                              <td className="px-3 py-2.5 font-bold text-white">
                                {idx + 1}. {r.name}
                              </td>
                              <td className="px-2 py-2.5 text-center text-zinc-300">{r.p}</td>
                              <td className="px-2 py-2.5 text-center font-bold text-emerald-400">{r.w}</td>
                              <td className="px-2 py-2.5 text-center text-red-400">{r.l}</td>
                              <td className="px-2 py-2.5 text-center text-zinc-300">{r.t}</td>
                              <td className="px-3 py-2.5 text-right font-black text-yellow-300">{r.pts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
