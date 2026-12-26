"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type TeamItem = { id: string; name: string; shortName?: string; group?: string };
type BallRecord = { innings?: number; runs?: number; batterRuns?: number; extraRuns?: number; wicket?: boolean; legal?: boolean };

type TournamentDoc = {
  id: string; name: string; overs?: number; status?: string; teams?: TeamItem[]; createdAt?: number;
};

type MatchDoc = {
  id: string; tournamentId?: string; tournamentName?: string; teamA: string; teamB: string;
  overs?: number; totalOvers?: number; status?: string; result?: string;
  firstInnings?: { team?: string; runs?: number; wickets?: number; balls?: number };
  scoreHistory?: BallRecord[];
};

export type StandingRow = {
  name: string; shortName: string; p: number; w: number; l: number; t: number; pts: number;
  runsFor: number; ballsFor: number; runsAgainst: number; ballsAgainst: number; nrr: number;
};

function getInningsTotals(history: BallRecord[], inn: number) {
  let runs = 0, wkts = 0, balls = 0;
  for (const b of history) {
    if ((b.innings || 1) !== inn) continue;
    runs += typeof b.runs === "number" ? b.runs : Number(b.batterRuns || 0) + Number(b.extraRuns || 0);
    if (b.wicket) wkts += 1;
    if (b.legal !== false) balls += 1;
  }
  return { runs, wkts, balls };
}

function fmtNrr(n: number) {
  const fixed = n.toFixed(3);
  return n > 0 ? `+${fixed}` : fixed;
}

export default function ProPointsTableView({ isAdmin = false }: { isAdmin?: boolean }) {
  const [tournaments, setTournaments] = useState<TournamentDoc[]>([]);
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [syncing, setSyncing] = useState(false);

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
    return () => { u1(); u2(); };
  }, [selectedId]);

  const current = useMemo(() => tournaments.find((t) => t.id === selectedId) || null, [tournaments, selectedId]);

  const completedMatches = useMemo(() => {
    if (!current) return [];
    return matches.filter(
      (m) => m.status === "Completed" && (m.tournamentId === current.id || (m.tournamentName && m.tournamentName === current.name))
    );
  }, [matches, current]);

  const groupsTable = useMemo(() => {
    const groups: Record<string, Record<string, StandingRow>> = {};
    const ensureRow = (groupName: string, teamName: string, shortName?: string) => {
      if (!groups[groupName]) groups[groupName] = {};
      if (!groups[groupName][teamName]) {
        groups[groupName][teamName] = {
          name: teamName, shortName: shortName || teamName.slice(0, 3).toUpperCase(),
          p: 0, w: 0, l: 0, t: 0, pts: 0, runsFor: 0, ballsFor: 0, runsAgainst: 0, ballsAgainst: 0, nrr: 0,
        };
      }
      return groups[groupName][teamName];
    };

    (current?.teams || []).forEach((tm) => ensureRow(tm.group || "Group A", tm.name, tm.shortName));
    const findTeamGroup = (teamName: string) => (current?.teams || []).find((t) => t.name === teamName)?.group || "Group A";

    for (const m of completedMatches) {
      const rowA = ensureRow(findTeamGroup(m.teamA), m.teamA);
      const rowB = ensureRow(findTeamGroup(m.teamB), m.teamB);
      rowA.p += 1; rowB.p += 1;

      const res = (m.result || "").toLowerCase();
      if (res.includes("tie") || res.includes("draw")) {
        rowA.t += 1; rowA.pts += 1; rowB.t += 1; rowB.pts += 1;
      } else if (res.includes(m.teamA.toLowerCase()) && res.includes("won")) {
        rowA.w += 1; rowA.pts += 2; rowB.l += 1;
      } else if (res.includes(m.teamB.toLowerCase()) && res.includes("won")) {
        rowB.w += 1; rowB.pts += 2; rowA.l += 1;
      }

      const hist = m.scoreHistory || [];
      if (hist.length > 0) {
        const quotaBalls = (m.totalOvers || m.overs || current?.overs || 12) * 6;
        const inn1 = getInningsTotals(hist, 1);
        const inn2 = getInningsTotals(hist, 2);
        const inn1Team = m.firstInnings?.team || m.teamA;
        const inn1Row = inn1Team === m.teamA ? rowA : rowB;
        const inn2Row = inn1Team === m.teamA ? rowB : rowA;
        const b1 = inn1.wkts >= 10 ? quotaBalls : inn1.balls;
        const b2 = inn2.wkts >= 10 ? quotaBalls : inn2.balls;

        if (b1 > 0 && b2 > 0) {
          inn1Row.runsFor += inn1.runs; inn1Row.ballsFor += b1;
          inn1Row.runsAgainst += inn2.runs; inn1Row.ballsAgainst += b2;
          inn2Row.runsFor += inn2.runs; inn2Row.ballsFor += b2;
          inn2Row.runsAgainst += inn1.runs; inn2Row.ballsAgainst += b1;
        }
      }
    }

    const sorted: Record<string, StandingRow[]> = {};
    for (const [gName, map] of Object.entries(groups)) {
      const list = Object.values(map).map((r) => {
        const rrFor = r.ballsFor > 0 ? (r.runsFor / r.ballsFor) * 6 : 0;
        const rrAgainst = r.ballsAgainst > 0 ? (r.runsAgainst / r.ballsAgainst) * 6 : 0;
        return { ...r, nrr: rrFor - rrAgainst };
      });
      list.sort((a, b) => b.pts - a.pts || b.w - a.w || b.nrr - a.nrr);
      sorted[gName] = list;
    }
    return sorted;
  }, [current, completedMatches]);

  async function syncToFirebase() {
    if (!current) return;
    setSyncing(true);
    try {
      await updateDoc(doc(db, "tournaments", current.id), { standings: groupsTable, standingsUpdatedAt: Date.now() });
      alert("Points Table & NRR Firebase par sync ho gaya!");
    } catch {
      alert("Sync nahi ho saka.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0b1117] pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">ROYAL CRICKET BEDAULI</p>
            <h1 className="text-base font-black text-white">
              🏆 {isAdmin ? "Admin Points Table & NRR" : "Tournament Points Table"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && current && (
              <button
                type="button"
                disabled={syncing}
                onClick={syncToFirebase}
                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {syncing ? "Syncing..." : "🔄 Sync"}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-yellow-300"
            >
              🖨️ Print
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        {/* Tournament Selector */}
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-3 print:hidden">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white"
          >
            {tournaments.length === 0 && <option value="">Koi tournament nahi hai</option>}
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.status || "Live"})
              </option>
            ))}
          </select>
          {isAdmin && (
            <Link href="/admin/matches" className="rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-bold text-emerald-300 hover:bg-slate-700">
              + Matches
            </Link>
          )}
        </section>

        {/* Summary Strip */}
        {current && (
          <section className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 text-center">
              <p className="text-[10px] font-bold uppercase text-slate-400">Groups</p>
              <p className="mt-0.5 text-xl font-black text-white">{Object.keys(groupsTable).length}</p>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-3 text-center">
              <p className="text-[10px] font-bold uppercase text-emerald-400">Completed</p>
              <p className="mt-0.5 text-xl font-black text-emerald-300">{completedMatches.length}</p>
            </div>
            <div className="rounded-2xl border border-yellow-500/30 bg-slate-900 p-3 text-center">
              <p className="text-[10px] font-bold uppercase text-yellow-400">Format</p>
              <p className="mt-0.5 text-xl font-black text-yellow-300">{current.overs || 12} Ov</p>
            </div>
          </section>
        )}

        {/* Group Tables */}
        {Object.keys(groupsTable).length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-xs text-slate-400">
            Is tournament mein abhi koi teams ya completed matches nahi hain.
          </div>
        ) : (
          Object.entries(groupsTable).map(([groupName, rows]) => (
            <section key={groupName} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl">
              <div className="flex items-center justify-between bg-[#007a5e] px-4 py-2.5">
                <h2 className="text-xs font-black uppercase tracking-wider text-white">{groupName}</h2>
                <span className="text-[10px] font-bold text-yellow-200">Top 2 Qualify (Q)</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400">
                    <tr>
                      <th className="px-3 py-2.5">#</th>
                      <th className="px-2 py-2.5">Team</th>
                      <th className="px-2 py-2.5 text-center">M</th>
                      <th className="px-2 py-2.5 text-center">W</th>
                      <th className="px-2 py-2.5 text-center">L</th>
                      <th className="px-2 py-2.5 text-center">T</th>
                      <th className="px-2 py-2.5 text-center">Pts</th>
                      <th className="px-3 py-2.5 text-right">NRR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {rows.map((r, i) => (
                      <tr key={r.name} className={i < 2 ? "bg-emerald-950/30" : "hover:bg-slate-800/40"}>
                        <td className="px-3 py-3 font-black text-slate-400">
                          {i + 1}
                          {i < 2 && (
                            <span className="ml-1 rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] font-black text-emerald-300">
                              Q
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-3 font-bold text-white">{r.name}</td>
                        <td className="px-2 py-3 text-center text-slate-300">{r.p}</td>
                        <td className="px-2 py-3 text-center font-bold text-emerald-400">{r.w}</td>
                        <td className="px-2 py-3 text-center text-red-400">{r.l}</td>
                        <td className="px-2 py-3 text-center text-slate-300">{r.t}</td>
                        <td className="px-2 py-3 text-center font-black text-yellow-300">{r.pts}</td>
                        <td className={`px-3 py-3 text-right font-mono font-bold ${
                          r.nrr > 0 ? "text-emerald-400" : r.nrr < 0 ? "text-red-400" : "text-slate-400"
                        }`}>
                          {fmtNrr(r.nrr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
