"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type MatchDoc = {
  id: string;
  tournamentName?: string;
  series?: string;
  title?: string;
  teamA?: string;
  teamB?: string;
  team1?: string;
  team2?: string;
  overs?: number | string;
  date?: string;
  time?: string;
  venue?: string;
  ground?: string;
  status?: string;
  scoreA?: string;
  scoreB?: string;
  result?: string;
  createdAt?: number;
};

type FilterTab = "ALL" | "LIVE" | "UPCOMING" | "COMPLETED";

function normalizeStatus(m: MatchDoc): "LIVE" | "UPCOMING" | "COMPLETED" {
  const s = (m.status || "").toLowerCase();
  if (s === "live" || s === "in progress" || s === "ongoing") return "LIVE";
  if (s === "completed" || s === "finished" || s === "result" || Boolean(m.result)) return "COMPLETED";
  return "UPCOMING";
}

export default function PublicMatchesPage() {
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "matches"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as MatchDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setMatches(list);
    });
    return () => unsub();
  }, []);

  const counts = useMemo(() => {
    let live = 0, upcoming = 0, completed = 0;
    matches.forEach((m) => {
      const st = normalizeStatus(m);
      if (st === "LIVE") live++;
      else if (st === "COMPLETED") completed++;
      else upcoming++;
    });
    return { all: matches.length, live, upcoming, completed };
  }, [matches]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matches.filter((m) => {
      const st = normalizeStatus(m);
      const okTab = tab === "ALL" || st === tab;
      const tA = (m.teamA || m.team1 || "").toLowerCase();
      const tB = (m.teamB || m.team2 || "").toLowerCase();
      const tour = (m.tournamentName || m.series || m.title || "").toLowerCase();
      const okQ = !q || tA.includes(q) || tB.includes(q) || tour.includes(q);
      return okTab && okQ;
    });
  }, [matches, tab, search]);

  return (
    <main className="min-h-screen bg-[#f2f5f7] pb-24">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#fef08a" }}>
            ROYAL CRICKET BEDAULI
          </p>
          <h1 className="text-base font-black" style={{ color: "#ffffff" }}>
            🏏 Match Center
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
        {/* Filter Tabs */}
        <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          {[
            { key: "ALL", label: `All (${counts.all})` },
            { key: "LIVE", label: `Live (${counts.live})` },
            { key: "UPCOMING", label: `Upcoming (${counts.upcoming})` },
            { key: "COMPLETED", label: `Results (${counts.completed})` },
          ].map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as FilterTab)}
                className="rounded-xl py-2 text-[11px] font-black transition"
                style={{
                  backgroundColor: active ? "#009270" : "transparent",
                  color: active ? "#ffffff" : "#334155",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Search team or tournament..."
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold shadow-sm outline-none focus:border-[#009270]"
          style={{ color: "#0f172a" }}
        />

        {/* Matches List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-bold" style={{ color: "#64748b" }}>
            Is category mein abhi koi match nahi hai.
          </div>
        ) : (
          <section className="grid gap-3 sm:grid-cols-2">
            {filtered.map((m) => {
              const st = normalizeStatus(m);
              const tA = m.teamA || m.team1 || "Team A";
              const tB = m.teamB || m.team2 || "Team B";
              const tour = m.tournamentName || m.series || m.title || "Royal Cricket Match";

              const badgeStyle =
                st === "LIVE"
                  ? { bg: "#fee2e2", text: "#dc2626", label: "● LIVE" }
                  : st === "COMPLETED"
                  ? { bg: "#ecfdf5", text: "#007a5e", label: "COMPLETED" }
                  : { bg: "#fef9c3", text: "#854d0e", label: "UPCOMING" };

              return (
                <article
                  key={m.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-[#009270]"
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between border-b border-slate-100 bg-[#f8fafc] px-4 py-2.5">
                    <span className="truncate text-xs font-black" style={{ color: "#007a5e" }}>
                      🏆 {tour}
                    </span>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                      style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.text }}
                    >
                      {badgeStyle.label}
                    </span>
                  </div>

                  {/* Teams Face-off */}
                  <div className="space-y-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-black shadow-sm"
                          style={{ backgroundColor: "#009270", color: "#ffffff" }}
                        >
                          {tA.slice(0, 2).toUpperCase()}
                        </div>
                        <p className="mt-1.5 w-full truncate text-sm font-black" style={{ color: "#0f172a" }}>
                          {tA}
                        </p>
                        {m.scoreA && (
                          <p className="text-xs font-black" style={{ color: "#007a5e" }}>
                            {m.scoreA}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-center">
                        <span
                          className="rounded-lg px-2.5 py-1 text-[11px] font-black"
                          style={{ backgroundColor: "#e2e8f0", color: "#0b2a5b" }}
                        >
                          VS
                        </span>
                        {m.overs && (
                          <span className="mt-1 text-[10px] font-bold" style={{ color: "#64748b" }}>
                            {m.overs} Overs
                          </span>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-black shadow-sm"
                          style={{ backgroundColor: "#0b2a5b", color: "#fef08a" }}
                        >
                          {tB.slice(0, 2).toUpperCase()}
                        </div>
                        <p className="mt-1.5 w-full truncate text-sm font-black" style={{ color: "#0f172a" }}>
                          {tB}
                        </p>
                        {m.scoreB && (
                          <p className="text-xs font-black" style={{ color: "#0b2a5b" }}>
                            {m.scoreB}
                          </p>
                        )}
                      </div>
                    </div>

                    {m.result && (
                      <p
                        className="rounded-xl px-3 py-1.5 text-center text-xs font-black"
                        style={{ backgroundColor: "#ecfdf5", color: "#007a5e" }}
                      >
                        ✅ {m.result}
                      </p>
                    )}

                    {/* Meta Info */}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] font-semibold" style={{ color: "#64748b" }}>
                      <span>📍 {m.venue || m.ground || "Bedauli"}</span>
                      <span>🗓️ {m.date || "TBA"}{m.time ? ` · ${m.time}` : ""}</span>
                    </div>

                    {/* Action Link */}
                    <Link
                      href={st === "LIVE" ? "/live-score" : "/scorecards"}
                      className="block w-full rounded-xl bg-[#009270] py-2 text-center text-xs font-black uppercase tracking-wider shadow-sm"
                      style={{ color: "#ffffff" }}
                    >
                      {st === "LIVE" ? "Watch Live Score →" : "Match Details →"}
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
