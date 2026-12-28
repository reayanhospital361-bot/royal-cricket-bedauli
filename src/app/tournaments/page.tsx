"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type TournamentDoc = {
  id: string;
  name: string;
  city?: string;
  ground?: string;
  organiser?: string;
  startDate?: string;
  endDate?: string;
  format?: string;
  status?: string;
  banner?: string;
  logo?: string;
  teams?: string[];
};

type TeamDoc = { id: string; name: string; logo?: string; city?: string; tournamentId?: string };
type MatchDoc = {
  id: string;
  tournamentId?: string;
  teamA?: string;
  teamB?: string;
  date?: string;
  status?: string;
  result?: string;
  scoreA?: string;
  scoreB?: string;
};

export default function PublicTournamentsPage() {
  const [tournaments, setTournaments] = useState<TournamentDoc[]>([]);
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [tab, setTab] = useState<"info" | "teams" | "matches" | "points">("info");

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "tournaments"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TournamentDoc);
      setTournaments(list);
      if (list.length > 0 && !selectedId) setSelectedId(list[0].id);
    });
    const u2 = onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TeamDoc));
    });
    const u3 = onSnapshot(collection(db, "publicMatches"), (snap) => {
      setMatches(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MatchDoc));
    });
    return () => { u1(); u2(); u3(); };
  }, [selectedId]);

  const active = useMemo(
    () => tournaments.find((t) => t.id === selectedId) || tournaments[0] || null,
    [tournaments, selectedId]
  );

  const tTeams = useMemo(() => {
    if (!active) return [];
    const byId = teams.filter((t) => t.tournamentId === active.id);
    return byId.length > 0 ? byId : teams;
  }, [teams, active]);

  const tMatches = useMemo(() => {
    if (!active) return [];
    return matches.filter((m) => m.tournamentId === active.id);
  }, [matches, active]);

  return (
    <main className="min-h-screen bg-[#f2f5f7] pb-20">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#fef08a" }}>
            ROYAL CRICKET BEDAULI
          </p>
          <h1 className="text-base font-black" style={{ color: "#ffffff" }}>
            🏆 Tournaments & Series
          </h1>
        </div>
        <Link
          href="/live-score"
          className="rounded-full bg-white px-4 py-1.5 text-xs font-black shadow-sm"
          style={{ color: "#007a5e" }}
        >
          Live Score
        </Link>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        {/* Tournament Selector Pills */}
        {tournaments.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {tournaments.map((t) => {
              const isAct = active?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className="shrink-0 rounded-xl px-4 py-2 text-xs font-black shadow-sm transition"
                  style={{
                    backgroundColor: isAct ? "#009270" : "#ffffff",
                    color: isAct ? "#ffffff" : "#0f172a",
                    border: isAct ? "1px solid #007a5e" : "1px solid #cbd5e1",
                  }}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
        )}

        {!active ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-bold" style={{ color: "#475569" }}>
            Abhi koi tournament available nahi hai.
          </div>
        ) : (
          <>
            {/* Hero Banner Card */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="relative h-36 w-full bg-gradient-to-r from-[#007a5e] via-[#005a45] to-[#0b2a5b]">
                {active.banner && (
                  <img src={active.banner} alt={active.name} className="h-full w-full object-cover opacity-80" />
                )}
                <span
                  className="absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider shadow"
                  style={{ backgroundColor: "#0f172a", color: "#4ade80" }}
                >
                  {active.status || "UPCOMING"}
                </span>
              </div>

              <div className="flex items-center gap-3.5 p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#009270] bg-emerald-50 text-3xl shadow-sm">
                  {active.logo ? <img src={active.logo} alt={active.name} className="h-full w-full object-cover" /> : "🏆"}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-black" style={{ color: "#0f172a" }}>
                    {active.name}
                  </h2>
                  <p className="text-xs font-bold" style={{ color: "#007a5e" }}>
                    📍 {active.city || active.ground || "Bedauli, Kapilvastu"}
                  </p>
                  <span
                    className="mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase"
                    style={{ backgroundColor: "#e0f2fe", color: "#0369a1" }}
                  >
                    {active.format || "Group / League"}
                  </span>
                </div>
              </div>
            </section>

            {/* Tabs */}
            <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
              {[
                { key: "info", label: "Info" },
                { key: "teams", label: `Teams (${tTeams.length})` },
                { key: "matches", label: `Matches (${tMatches.length})` },
                { key: "points", label: "Points" },
              ].map((item) => {
                const isTab = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key as typeof tab)}
                    className="rounded-xl py-2 text-xs font-black transition"
                    style={{
                      backgroundColor: isTab ? "#009270" : "transparent",
                      color: isTab ? "#ffffff" : "#334155",
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            {tab === "info" && (
              <section className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between px-4 py-3.5">
                  <span className="text-xs font-bold" style={{ color: "#64748b" }}>Tournament Dates</span>
                  <span className="text-xs font-black" style={{ color: "#0f172a" }}>
                    {active.startDate || "TBA"} {active.endDate ? `to ${active.endDate}` : ""}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3.5">
                  <span className="text-xs font-bold" style={{ color: "#64748b" }}>City & Ground</span>
                  <span className="text-xs font-black" style={{ color: "#0f172a" }}>
                    {active.ground || active.city || "Bedauli"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3.5">
                  <span className="text-xs font-bold" style={{ color: "#64748b" }}>Organiser</span>
                  <span className="text-xs font-black" style={{ color: "#007a5e" }}>
                    {active.organiser || "Royal Cricket Bedauli"}
                  </span>
                </div>
              </section>
            )}

            {tab === "teams" && (
              <section className="grid gap-2.5 sm:grid-cols-2">
                {tTeams.length === 0 ? (
                  <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs font-bold" style={{ color: "#64748b" }}>
                    Abhi koi team add nahi hui hai.
                  </div>
                ) : (
                  tTeams.map((tm) => (
                    <div key={tm.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#009270] bg-emerald-50 text-sm font-black" style={{ color: "#007a5e" }}>
                        {tm.logo ? <img src={tm.logo} alt={tm.name} className="h-full w-full object-cover" /> : tm.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-black" style={{ color: "#0f172a" }}>{tm.name}</p>
                        {tm.city && <p className="text-[11px] font-semibold" style={{ color: "#64748b" }}>📍 {tm.city}</p>}
                      </div>
                    </div>
                  ))
                )}
              </section>
            )}

            {tab === "matches" && (
              <section className="space-y-2.5">
                {tMatches.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs font-bold" style={{ color: "#64748b" }}>
                    Abhi koi match schedule nahi hua hai.
                  </div>
                ) : (
                  tMatches.map((m) => (
                    <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span style={{ color: "#007a5e" }}>{m.status || "Scheduled"}</span>
                        <span style={{ color: "#64748b" }}>{m.date || ""}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-black" style={{ color: "#0f172a" }}>
                        {m.teamA || "Team A"} vs {m.teamB || "Team B"}
                      </p>
                      {m.result && <p className="mt-1 text-xs font-bold" style={{ color: "#007a5e" }}>{m.result}</p>}
                    </div>
                  ))
                )}
              </section>
            )}

            {tab === "points" && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <p className="text-xs font-bold" style={{ color: "#475569" }}>
                  Full Tournament Points Table & Net Run Rate dekhne ke liye:
                </p>
                <Link
                  href="/points-table"
                  className="mt-3 inline-block rounded-xl bg-[#009270] px-5 py-2.5 text-xs font-black shadow-sm"
                  style={{ color: "#ffffff" }}
                >
                  Open Points Table →
                </Link>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
