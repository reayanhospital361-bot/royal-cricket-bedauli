"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import CricbuzzMenu from "@/components/CricbuzzMenu";
import ProPointsTableView from "@/components/ProPointsTableView";

class PublicPointsErrorBoundary extends React.Component<
  { children: React.ReactNode; onError?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

type TeamDoc = {
  id: string;
  name: string;
  shortName: string;
  tournamentId?: string;
  played?: number;
  won?: number;
  lost?: number;
  points?: number;
  nrr?: string | number;
};

type MatchDoc = {
  id: string;
  tournamentId?: string;
  teamA?: string;
  teamB?: string;
  status?: string;
  result?: string;
  winner?: string;
  firstInnings?: { team?: string; runs?: number; overs?: number };
  secondInnings?: { team?: string; runs?: number; overs?: number };
};

export default function PublicPointsTablePage() {
  const [fallback, setFallback] = useState(false);
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [selectedTournament, setSelectedTournament] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!fallback) return;
    (async () => {
      try {
        const [tSnap, mSnap] = await Promise.all([
          getDocs(collection(db, "teams")),
          getDocs(collection(db, "publicMatches")),
        ]);
        setTeams(
          tSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              name: String(x.name || "Team"),
              shortName: String(x.shortName || (x.name || "TM").slice(0, 3).toUpperCase()),
              tournamentId: x.tournamentId ? String(x.tournamentId) : undefined,
              played: Number(x.played || 0),
              won: Number(x.won || 0),
              lost: Number(x.lost || 0),
              points: Number(x.points || 0),
              nrr: x.nrr ?? "0.000",
            };
          })
        );
        setMatches(
          mSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MatchDoc, "id">) }))
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [fallback]);

  const tournamentIds = useMemo(() => {
    const set = new Set<string>();
    teams.forEach((t) => t.tournamentId && set.add(t.tournamentId));
    matches.forEach((m) => m.tournamentId && set.add(m.tournamentId));
    return Array.from(set);
  }, [teams, matches]);

  const standings = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; shortName: string; p: number; w: number; l: number; t: number; pts: number; nrr: number }
    >();

    teams
      .filter((tm) => selectedTournament === "ALL" || tm.tournamentId === selectedTournament)
      .forEach((tm) => {
        map.set(tm.name.toLowerCase(), {
          id: tm.id,
          name: tm.name,
          shortName: tm.shortName,
          p: 0,
          w: 0,
          l: 0,
          t: 0,
          pts: 0,
          nrr: Number(tm.nrr || 0) || 0,
        });
      });

    const completed = matches.filter(
      (m) =>
        (selectedTournament === "ALL" || m.tournamentId === selectedTournament) &&
        /completed|finished|result|won/i.test(`${m.status || ""} ${m.result || ""}`)
    );

    if (completed.length === 0) {
      return teams
        .filter((tm) => selectedTournament === "ALL" || tm.tournamentId === selectedTournament)
        .map((tm) => ({
          id: tm.id,
          name: tm.name,
          shortName: tm.shortName,
          p: Number(tm.played || 0),
          w: Number(tm.won || 0),
          l: Number(tm.lost || 0),
          t: 0,
          pts: Number(tm.points || 0),
          nrr: Number(tm.nrr || 0) || 0,
        }))
        .sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
    }

    for (const m of completed) {
      const aName = (m.teamA || "").trim();
      const bName = (m.teamB || "").trim();
      if (!aName || !bName) continue;
      const aKey = aName.toLowerCase();
      const bKey = bName.toLowerCase();
      if (!map.has(aKey)) map.set(aKey, { id: aKey, name: aName, shortName: aName.slice(0, 3).toUpperCase(), p: 0, w: 0, l: 0, t: 0, pts: 0, nrr: 0 });
      if (!map.has(bKey)) map.set(bKey, { id: bKey, name: bName, shortName: bName.slice(0, 3).toUpperCase(), p: 0, w: 0, l: 0, t: 0, pts: 0, nrr: 0 });
      const rowA = map.get(aKey)!;
      const rowB = map.get(bKey)!;
      rowA.p += 1;
      rowB.p += 1;

      const res = (m.result || m.winner || "").toLowerCase();
      if (res.includes(aKey) && !res.includes(bKey)) {
        rowA.w += 1;
        rowA.pts += 2;
        rowB.l += 1;
      } else if (res.includes(bKey) && !res.includes(aKey)) {
        rowB.w += 1;
        rowB.pts += 2;
        rowA.l += 1;
      } else {
        rowA.t += 1;
        rowB.t += 1;
        rowA.pts += 1;
        rowB.pts += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.pts - a.pts || b.w - a.w || b.nrr - a.nrr);
  }, [teams, matches, selectedTournament]);

  if (!fallback) {
    return (
      <PublicPointsErrorBoundary onError={() => setFallback(true)}>
        <ProPointsTableView isAdmin={false} />
      </PublicPointsErrorBoundary>
    );
  }

  return (
    <main className="min-h-screen bg-[#e5e7eb] pb-20 text-slate-900">
      <header className="sticky top-0 z-40 bg-[#009270] px-3 py-2.5 text-white shadow-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <CricbuzzMenu />
          <Link href="/" className="text-base font-black">Royal Cricket Bedauli</Link>
          <Link href="/live-score" className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#009270]">LIVE</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-3 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-4 shadow-sm">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">📊 Points Table</h1>
            <p className="text-xs text-slate-500">Auto-calculated from completed matches</p>
          </div>
          {tournamentIds.length > 0 && (
            <select
              value={selectedTournament}
              onChange={(e) => setSelectedTournament(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold"
            >
              <option value="ALL">All Tournaments</option>
              {tournamentIds.map((id) => (
                <option key={id} value={id}>{id}</option>
              ))}
            </select>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Loading points table...</p>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#009270] text-white">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Team</th>
                  <th className="p-3 text-center">P</th>
                  <th className="p-3 text-center">W</th>
                  <th className="p-3 text-center">L</th>
                  <th className="p-3 text-center">T</th>
                  <th className="p-3 text-center">Pts</th>
                  <th className="p-3 text-right">NRR</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((r, i) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="p-3 font-bold text-slate-500">{i + 1}</td>
                    <td className="p-3 font-extrabold text-slate-900">{r.name}</td>
                    <td className="p-3 text-center">{r.p}</td>
                    <td className="p-3 text-center font-bold text-emerald-700">{r.w}</td>
                    <td className="p-3 text-center text-rose-600">{r.l}</td>
                    <td className="p-3 text-center">{r.t}</td>
                    <td className="p-3 text-center font-black text-[#009270]">{r.pts}</td>
                    <td className="p-3 text-right font-mono">{r.nrr >= 0 ? `+${r.nrr.toFixed(3)}` : r.nrr.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-3xl grid-cols-5 py-1.5 text-center text-[11px] font-medium text-slate-600">
          <Link href="/" className="flex flex-col items-center gap-0.5"><span className="text-base">🏠</span><span>Home</span></Link>
          <Link href="/matches" className="flex flex-col items-center gap-0.5"><span className="text-base">🏏</span><span>Matches</span></Link>
          <Link href="/tournaments" className="flex flex-col items-center gap-0.5"><span className="text-base">🏆</span><span>Series</span></Link>
          <Link href="/videos" className="flex flex-col items-center gap-0.5"><span className="text-base">▶️</span><span>Videos</span></Link>
          <Link href="/news" className="flex flex-col items-center gap-0.5"><span className="text-base">📰</span><span>News</span></Link>
        </div>
      </nav>
    </main>
  );
}
