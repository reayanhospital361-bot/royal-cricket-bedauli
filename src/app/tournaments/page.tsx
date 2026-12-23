"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicNav } from "@/components/PublicShell";

type Tournament = {
  id: string;
  name: string;
  season?: string;
  venue?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  format?: string;
  overs?: number;
  teams?: string[];
};

type Match = {
  id: string;
  tournamentId?: string;
  tournament?: string;
  teamA?: string;
  teamB?: string;
  matchDate?: string;
  venue?: string;
  overs?: number;
  status?: string;
  round?: string;
  liveScore?: { runs?: number; wickets?: number; balls?: number };
  inningsScores?: Record<string, { runs?: number; wickets?: number; balls?: number }>;
  winner?: string;
  result?: string;
};

type Team = { id: string; name: string };

export default function TournamentPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selected, setSelected] = useState("");
  const [tab, setTab] = useState("Fixtures");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stopT = onSnapshot(collection(db, "tournaments"), snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Tournament[];
      setTournaments(data);
      setSelected(old => old || data[0]?.id || "");
      setLoading(false);
    }, error => {
      console.error(error);
      setLoading(false);
    });
    const stopM = onSnapshot(collection(db, "publicMatches"), snap => {
      setMatches(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Match[]);
    });
    const stopTeams = onSnapshot(collection(db, "teams"), snap => {
      setTeams(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Team[]);
    });
    return () => { stopT(); stopM(); stopTeams(); };
  }, []);

  const tournament = tournaments.find(t => t.id === selected);
  const tournamentMatches = useMemo(() => matches.filter(m =>
    (m.tournamentId && m.tournamentId === selected) ||
    (!m.tournamentId && m.tournament === tournament?.name)
  ).sort((a, b) => (a.matchDate || "").localeCompare(b.matchDate || "")),
  [matches, selected, tournament]);

  const registeredTeams = (tournament?.teams || []).map(id =>
    teams.find(t => t.id === id)
  ).filter(Boolean) as Team[];

  const completed = tournamentMatches.filter(m => m.status === "Completed");
  const live = tournamentMatches.filter(m => m.status === "Live");
  const upcoming = tournamentMatches.filter(m => m.status !== "Completed" && m.status !== "Live");

  const button = (value: string) =>
    `rounded-xl px-4 py-2 font-bold ${tab === value ? "bg-green-800 text-white" : "bg-green-100 text-green-900"}`;

  return (
    <main className="min-h-screen bg-[#eef4ef] p-4 text-green-950 md:p-8">
      <PublicNav />
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 rounded-2xl bg-green-800 p-6 text-white">
          <p className="font-bold text-yellow-300">ROYAL CRICKET BEDAULI</p>
          <h1 className="mt-2 text-3xl font-black">Tournament Center</h1>
          <p className="mt-2 text-green-100">Fixtures • Teams • Results • Champions</p>
        </header>

        {loading ? <p className="p-5">Loading tournaments...</p> : tournaments.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center">Abhi koi tournament available nahi hai.</div>
        ) : <>
          <select className="mb-5 w-full rounded-xl border border-green-300 bg-white p-4 font-bold"
            value={selected} onChange={e => setSelected(e.target.value)}>
            {tournaments.map(t => <option key={t.id} value={t.id}>{t.name} {t.season || ""}</option>)}
          </select>

          {tournament && <>
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-black">{tournament.name}</h2>
                  <p className="mt-1 text-gray-600">{tournament.season} • {tournament.venue}</p>
                  <p className="mt-1 text-sm">{tournament.startDate || "Date pending"} — {tournament.endDate || "Date pending"}</p>
                </div>
                <span className="h-fit rounded-full bg-yellow-100 px-4 py-2 font-bold text-yellow-900">{tournament.status || "Upcoming"}</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  ["Teams", registeredTeams.length],
                  ["Matches", tournamentMatches.length],
                  ["Live", live.length],
                  ["Completed", completed.length]
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-green-50 p-4">
                    <p className="text-sm text-gray-600">{label}</p>
                    <p className="text-2xl font-black text-green-800">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="my-5 flex flex-wrap gap-2">
              {["Fixtures", "Live", "Results", "Teams"].map(t => (
                <button key={t} className={button(t)} onClick={() => setTab(t)}>{t}</button>
              ))}
            </div>

            {tab === "Teams" && (
              <section className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {registeredTeams.map(team => (
                  <article key={team.id} className="rounded-xl bg-white p-4 shadow-sm">
                    <h3 className="font-black">{team.name}</h3>
                    <p className="mt-1 text-sm text-gray-500">Registered Team</p>
                  </article>
                ))}
                {registeredTeams.length === 0 && <p className="rounded-xl bg-white p-5">Teams registration abhi nahi hui.</p>}
              </section>
            )}

            {(tab === "Fixtures" || tab === "Live" || tab === "Results") && (
              <section className="grid gap-3">
                {(tab === "Fixtures" ? upcoming : tab === "Live" ? live : completed).map(match => (
                  <article key={match.id} className="rounded-xl border border-green-100 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="text-xs font-bold uppercase text-green-700">{match.round || "Tournament Match"}</span>
                      <span className="text-xs font-bold text-gray-500">{match.matchDate || "Date pending"}</span>
                    </div>
                    <div className="my-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <p className="font-black">{match.teamA || "Team A"}</p>
                      <span className="font-bold text-yellow-600">VS</span>
                      <p className="text-right font-black">{match.teamB || "Team B"}</p>
                    </div>
                    {match.status === "Live" && (
                      <p className="rounded-lg bg-red-50 p-3 font-bold text-red-700">
                        LIVE: {match.liveScore?.runs || 0}/{match.liveScore?.wickets || 0}
                        {" "}({Math.floor((match.liveScore?.balls || 0) / 6)}.{(match.liveScore?.balls || 0) % 6} overs)
                      </p>
                    )}
                    {match.status === "Completed" && (
                      <p className="rounded-lg bg-green-50 p-3 text-sm font-bold text-green-800">
                        {match.result || match.winner || "Match completed"}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-gray-500">{match.venue || tournament.venue} • {match.overs || tournament.overs || 10} Overs</p>
                  </article>
                ))}
                {(tab === "Fixtures" ? upcoming : tab === "Live" ? live : completed).length === 0 && (
                  <div className="rounded-xl bg-white p-6 text-center">Is section mein abhi matches nahi hain.</div>
                )}
              </section>
            )}
          </>}
        </>}
      </div>
    </main>
  );
}
