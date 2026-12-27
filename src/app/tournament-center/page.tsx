"use client";

import MatchScheduleCard from "@/components/MatchScheduleCard";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Tournament = {
  id: string;
  name: string;
  format?: string;
  status?: string;
  startDate?: string;
  venue?: string;
  teams?: string[];
  groups?: { name: string; teams: string[] }[];
};

type Match = {
  id: string;
  tournamentId?: string;
  tournament?: string;
  teamA?: string;
  teamB?: string;
  teamAId?: string;
  teamBId?: string;
  matchDate?: string;
  venue?: string;
  status?: string;
  round?: string;
  groupName?: string;
  overs?: number;
  liveScore?: {
    runs?: number;
    wickets?: number;
    balls?: number;
    innings?: number;
  };
  inningsScores?: any;
  winner?: string;
  winnerTeam?: string;
  result?: string;
};

type Standing = {
  id: string;
  name: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
};

const completed = (m: Match) =>
  (m.status || "").toLowerCase() === "completed";

function winnerId(m: Match) {
  const value = String(m.winnerTeam || m.winner || "").trim();
  if (!value) return "";
  if (value === m.teamAId || value === m.teamA) return m.teamAId || m.teamA || "";
  if (value === m.teamBId || value === m.teamB) return m.teamBId || m.teamB || "";
  return value;
}

function teamLabel(id: string, matches: Match[]) {
  for (const m of matches) {
    if (m.teamAId === id) return m.teamA || id;
    if (m.teamBId === id) return m.teamB || id;
    if (m.teamA === id || m.teamB === id) return id;
  }
  return id;
}

function getStandings(
  groupTeams: string[],
  groupMatches: Match[],
  allMatches: Match[]
): Standing[] {
  const rows = new Map<string, Standing>();

  groupTeams.forEach(id => {
    rows.set(id, {
      id,
      name: teamLabel(id, allMatches),
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
    });
  });

  groupMatches.filter(completed).forEach(m => {
    const a = m.teamAId || m.teamA || "";
    const b = m.teamBId || m.teamB || "";
    if (!rows.has(a) || !rows.has(b)) return;

    const A = rows.get(a)!;
    const B = rows.get(b)!;
    A.played++;
    B.played++;

    const w = winnerId(m);
    if (w === a) {
      A.won++;
      A.points += 2;
      B.lost++;
    } else if (w === b) {
      B.won++;
      B.points += 2;
      A.lost++;
    } else {
      A.tied++;
      B.tied++;
      A.points++;
      B.points++;
    }
  });

  return Array.from(rows.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.won - a.won ||
      a.name.localeCompare(b.name)
  );
}

function MatchCard({ match }: { match: Match }) {
  const isLive = (match.status || "").toLowerCase() === "live";
  const isDone = completed(match);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-800">
          {match.round || match.groupName || "Match"}
        </span>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
          isLive ? "bg-red-100 text-red-700" :
          isDone ? "bg-slate-100 text-slate-600" :
          "bg-amber-100 text-amber-800"
        }`}>
          {match.status || "Upcoming"}
        </span>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
        <p className="font-black">{match.teamA || "Team A"}</p>
        <span className="text-xs font-black text-slate-400">VS</span>
        <p className="font-black">{match.teamB || "Team B"}</p>
      </div>

      {isLive && match.liveScore && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-center font-black text-red-700">
          {match.liveScore.runs || 0}/{match.liveScore.wickets || 0}
          <span className="ml-2 text-xs font-semibold">
            ({Math.floor((match.liveScore.balls || 0) / 6)}.{(match.liveScore.balls || 0) % 6} overs)
          </span>
        </p>
      )}

      {isDone && (
        <p className="mt-3 text-center text-sm font-bold text-green-700">
          {match.result || (match.winner ? `${match.winner} won` : "Match Completed")}
        </p>
      )}

      <div className="mt-3 flex justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>{match.matchDate || formatTournamentSchedule()}</span>
        <span>{match.venue || "Venue TBA"}</span>
      </div>
    </article>
  );
}

export default function TournamentCenterPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("All");

  useEffect(() => {
    const stopT = onSnapshot(collection(db, "tournaments"), snap => {
      const data = snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
      })) as Tournament[];
      setTournaments(data);
      setSelected(old => old || data[0]?.id || "");
      setLoading(false);
    }, error => {
      console.error(error);
      setLoading(false);
    });

    const stopM = onSnapshot(collection(db, "publicMatches"), snap => {
      setMatches(snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
      })) as Match[]);
    }, console.error);

    return () => {
      stopT();
      stopM();
    };
  }, []);

  const tournament = tournaments.find(t => t.id === selected);

  const tournamentMatches = useMemo(() => {
    if (!tournament) return [];
    return matches.filter(m =>
      m.tournamentId === tournament.id ||
      (!m.tournamentId && m.tournament === tournament.name)
    ).sort((a, b) =>
      String(a.matchDate || "").localeCompare(String(b.matchDate || ""))
    );
  }, [matches, tournament]);

  const visibleMatches = tournamentMatches.filter(m => {
    if (tab === "All") return true;
    return (m.status || "").toLowerCase() === tab.toLowerCase();
  });

  const groups = useMemo(() => {
    if (!tournament) return [];
    const configured = tournament.groups || [];
    const names = new Set(configured.map(g => g.name));
    tournamentMatches.forEach(m => {
      if (m.groupName) names.add(m.groupName);
    });
    return Array.from(names).sort().map(name => {
      const saved = configured.find(g => g.name === name);
      const groupMatches = tournamentMatches.filter(m => m.groupName === name);
      const ids = saved?.teams?.length
        ? saved.teams
        : Array.from(new Set(groupMatches.flatMap(m => [
            m.teamAId || m.teamA || "",
            m.teamBId || m.teamB || "",
          ]).filter(Boolean)));

      return {
        name,
        rows: getStandings(ids, groupMatches, tournamentMatches),
        matches: groupMatches,
      };
    });
  }, [tournament, tournamentMatches]);

  const knockoutRounds = useMemo(() => {
    const rounds = [
      { name: "Quarter-Final", aliases: ["quarter-final", "quarter final", "quarterfinal", "qf"] },
      { name: "Semi-Final", aliases: ["semi-final", "semi final", "semifinal", "sf"] },
      { name: "Final", aliases: ["final"] },
    ];

    return rounds.map(round => ({
      ...round,
      matches: tournamentMatches.filter(m => {
        const value = (m.round || "").toLowerCase().trim();
        return round.aliases.some(alias => value === alias || value.includes(alias));
      }),
    }));
  }, [tournamentMatches]);

  const finalMatch = knockoutRounds[2].matches[0];
  const champion = finalMatch && completed(finalMatch)
    ? (finalMatch.winner || finalMatch.winnerTeam || "")
    : "";

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#009270] text-white shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-black tracking-wide">
            ROYAL CRICKET BEDAULI
            <span className="block text-xs font-medium text-green-100">
              BEDAULI • KAPILVASTU, NEPAL
            </span>
          </Link>
          <Link href="/" className="rounded-lg border border-white/30 px-3 py-2 text-sm">
            Home
          </Link>
        </div>
      </header>

      <section className="bg-gradient-to-r from-[#007a5e] to-[#009270] px-4 py-10 text-center text-white">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-100">
          Official Cricket Hub
        </p>
        <h1 className="mt-2 text-3xl font-black md:text-5xl">Tournament Center</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-green-50 md:text-base">
          Fixtures, group standings, knockout bracket and tournament champion.
        </p>
      </section>

      <div className="mx-auto max-w-6xl space-y-7 px-4 py-7">
        <section className="rounded-2xl border border-green-100 bg-white p-4 shadow-sm">
          <label className="mb-2 block text-sm font-bold text-slate-600">
            Select Tournament
          </label>
          <select
            value={selected}
            onChange={e => setSelected(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold outline-none focus:border-green-600"
          >
            {!tournaments.length && <option value="">No tournaments available</option>}
            {tournaments.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          {tournament && (
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl bg-green-50 p-3">
                <p className="text-xs text-slate-500">Format</p>
                <p className="font-bold text-green-800">{tournament.format || "Tournament"}</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs text-slate-500">Registered Teams</p>
                <p className="font-bold text-amber-800">{tournament.teams?.length || 0}</p>
              </div>
              <div className="rounded-xl bg-blue-50 p-3">
                <p className="text-xs text-slate-500">Fixtures</p>
                <p className="font-bold text-blue-800">{tournamentMatches.length}</p>
              </div>
              <div className="rounded-xl bg-purple-50 p-3">
                <p className="text-xs text-slate-500">Groups</p>
                <p className="font-bold text-purple-800">{groups.length}</p>
              </div>
            </div>
          )}
        </section>

        {groups.length > 0 && (
          <section>
            <div className="mb-4">
              <h2 className="text-2xl font-black">Group Standings</h2>
              <p className="text-sm text-slate-500">
                Completed group matches ke points ke hisaab se automatic table.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {groups.map(group => (
                <article key={group.name} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center justify-between bg-[#007a5e] px-4 py-3 text-white">
                    <h3 className="font-black">{group.name}</h3>
                    <span className="text-xs font-semibold">
                      {group.matches.filter(completed).length} matches completed
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-green-50 text-green-900">
                        <tr>
                          <th className="p-2"># / Team</th>
                          <th className="p-2 text-center">P</th>
                          <th className="p-2 text-center">W</th>
                          <th className="p-2 text-center">L</th>
                          <th className="p-2 text-center">Pts</th>
                          <th className="p-2 text-center">NRR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.rows.map((row, index) => (
                          <tr key={row.id} className={`border-t border-slate-100 ${index < 2 ? "bg-green-50/70" : ""}`}>
                            <td className="p-2 font-bold">
                              {index + 1}. {row.name}
                              {index < 2 && (
                                <span className="ml-1 rounded bg-amber-100 px-1 py-0.5 text-[9px] text-amber-800">
                                  TOP 2
                                </span>
                              )}
                            </td>
                            <td className="p-2 text-center">{row.played}</td>
                            <td className="p-2 text-center">{row.won}</td>
                            <td className="p-2 text-center">{row.lost}</td>
                            <td className="p-2 text-center font-black">{row.points}</td>
                            <td className="p-2 text-center">—</td>
                          </tr>
                        ))}
                        {group.rows.length === 0 && (
                          <tr><td colSpan={6} className="p-5 text-center text-slate-500">Teams not available yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <p className="px-3 py-2 text-[11px] text-slate-500">
                    NRR match innings data ke verified calculation ke baad show hoga.
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black">Knockout Bracket</h2>
              <p className="text-sm text-slate-500">Quarter-Final se Champion tak.</p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
              Knockout Stage
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {knockoutRounds.map(round => (
              <section key={round.name} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-3 border-b border-slate-100 pb-3 font-black text-green-800">
                  {round.name}
                </h3>
                {round.matches.length ? (
                  <div className="space-y-3">
                    {round.matches.map((m, i) => (
                      <div key={m.id} className="rounded-xl bg-slate-50 p-3">
                        <p className="mb-2 text-[11px] font-bold text-slate-500">
                          {round.name} {i + 1}
                        </p>
                        <p className="font-bold">{m.teamA || "TBD"}</p>
                        <div className="my-1 border-t border-slate-200" />
                        <p className="font-bold">{m.teamB || "TBD"}</p>
                        <p className="mt-2 text-xs font-semibold text-green-700">
                          {completed(m)
                            ? (m.result || `${m.winner || m.winnerTeam || "Winner"} won`)
                            : (m.status || "Awaiting match")}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
                    Fixtures not generated yet.
                  </div>
                )}
              </section>
            ))}
          </div>

          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center">
            <p className="text-xs font-black uppercase tracking-widest text-amber-800">Tournament Champion</p>
            {champion ? (
              <h3 className="mt-2 text-2xl font-black text-green-800">
                🏆 {champion}
              </h3>
            ) : (
              <p className="mt-2 font-bold text-slate-600">Champion will appear after Final result.</p>
            )}
          </div>
        </section>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black">Match Fixtures</h2>
            <div className="flex flex-wrap gap-2">
              {["All", "Live", "Upcoming", "Completed"].map(item => (
                <button
                  key={item}
                  onClick={() => setTab(item)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    tab === item ? "bg-[#009270] text-white" : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="rounded-xl bg-white p-6 text-center">Loading tournaments...</p>
          ) : visibleMatches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
              No {tab === "All" ? "" : tab.toLowerCase()} matches available.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visibleMatches.map(match => <MatchCard key={match.id} match={match} />)}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-[#007a5e] p-6 text-white">
          <h2 className="text-xl font-black">Follow Royal Cricket Bedauli</h2>
          <p className="mt-2 text-sm text-green-50">Match updates, scorecards and tournament news.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/live-score" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-green-800">Live Score</Link>
            <Link href="/points-table" className="rounded-xl border border-white px-4 py-3 text-sm font-bold text-white">Points Table</Link>
            <Link href="/teams" className="rounded-xl border border-white px-4 py-3 text-sm font-bold text-white">Teams</Link>
          </div>
        </section>
      </div>

      <footer className="bg-green-950 px-4 py-5 text-center text-sm text-green-100">
        © 2026 Royal Cricket Bedauli • Kapilvastu, Nepal
      </footer>
    
      <section className="mx-auto my-8 w-full max-w-6xl px-4">
        <div className="overflow-hidden rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-green-800 via-green-700 to-emerald-600 p-6 text-center text-white shadow-xl sm:p-9">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-300 bg-white/10 text-4xl">
            🏆
          </div>
          <p className="text-xs font-bold tracking-[0.3em] text-amber-200 sm:text-sm">
            ROYAL CRICKET BEDAULI
          </p>
          <h2 className="mt-2 text-2xl font-black uppercase sm:text-4xl">
            ROYAL CHAMPION
          </h2>
          <p className="mt-2 text-sm text-green-50 sm:text-base">
            Tournament Champion
          </p>
          <div className="mx-auto mt-5 max-w-xl rounded-xl border border-amber-300/60 bg-white/10 px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-200">
              Champion Team
            </p>
            <p className="mt-2 text-xl font-extrabold sm:text-2xl">
              {(() => {
                const finalMatch = matches.find(
                  (m) => String(m.round || "").toLowerCase().replace(/[\s-]/g, "") === "final"
                );
                if (!finalMatch || String(finalMatch.status || "").toLowerCase() !== "completed") {
                  return "To Be Decided";
                }
                const wt = String((finalMatch as any).winnerTeam || "").toUpperCase();
                const winner = wt === "A" ? finalMatch.teamA : wt === "B" ? finalMatch.teamB : finalMatch.winner;
                return winner || "To Be Decided";
              })()}
            </p>
          </div>
          <p className="mt-4 text-xs text-green-100">
            BEDAULI • KAPILVASTU • NEPAL
          </p>
        </div>
      </section>


<div className="my-3 grid grid-cols-1 gap-3 sm:grid-cols-2"><MatchScheduleCard match={{ id: "featured-1", title: "1st Match", tournamentName: "Royal Cricket Bedauli", teamA: "Royal Cricket Bedauli", teamB: "Challengers XI", startDate: "", startTime: "", venue: "Bedauli" }} /></div>
</main>
  );
}
