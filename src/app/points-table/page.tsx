"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicNav } from "@/components/PublicShell";
import {
  makeTournamentStandings,
  TournamentMatch
} from "@/lib/tournamentStandings";

type Tournament = {
  id: string;
  name: string;
  teams?: string[];
};

type Team = {
  id: string;
  name: string;
};

export default function PublicPointsTable() {
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stopMatches = onSnapshot(collection(db, "publicMatches"), snap => {
      setMatches(snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as TournamentMatch[]);
      setLoading(false);
    }, error => {
      console.error(error);
      setLoading(false);
    });

    const stopTournaments = onSnapshot(collection(db, "tournaments"), snap => {
      const data = snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as Tournament[];
      setTournaments(data);
      setSelected(old => old || data[0]?.id || "");
    });

    const stopTeams = onSnapshot(collection(db, "teams"), snap => {
      setTeams(snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as Team[]);
    });

    return () => {
      stopMatches();
      stopTournaments();
      stopTeams();
    };
  }, []);

  const tournament = tournaments.find(t => t.id === selected);

  const registeredNames = (tournament?.teams || [])
    .map(id => teams.find(t => t.id === id)?.name || "")
    .filter(Boolean);

  const standings = useMemo(() => makeTournamentStandings(
    matches,
    tournament?.name || "Friendly",
    registeredNames,
    selected
  ), [matches, tournament, registeredNames.join("|"), selected]);

  return (
    <main className="min-h-screen bg-[#eef4ef] p-4 text-green-950 md:p-8">
      <PublicNav />
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 rounded-2xl bg-green-800 p-6 text-white">
          <h1 className="text-2xl font-black text-yellow-300">ROYAL CRICKET BEDAULI</h1>
          <h2 className="mt-2 text-xl font-bold">Tournament Points Table & NRR</h2>
        </header>

        <a href="/" className="mb-5 inline-block rounded-lg bg-green-800 px-4 py-2 font-bold text-white">← Home</a>

        <label className="mb-5 block font-bold">
          Select Tournament
          <select
            className="mt-2 w-full rounded-xl border border-green-300 bg-white p-3"
            value={selected}
            onChange={e => setSelected(e.target.value)}
          >
            {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>

        {loading ? <p>Loading points table...</p> : (
          <div className="overflow-x-auto rounded-xl border border-green-200 bg-white shadow-sm">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-green-800 text-white">
                <tr>
                  {["Pos", "Team", "P", "W", "L", "T", "NR", "PTS", "NRR"].map(h =>
                    <th key={h} className="p-3">{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {standings.map((r, i) => (
                  <tr key={r.team} className="border-b border-green-100">
                    <td className="p-3 font-bold">{i + 1}</td>
                    <td className="p-3 font-bold">{r.team}</td>
                    <td className="p-3">{r.played}</td>
                    <td className="p-3">{r.won}</td>
                    <td className="p-3">{r.lost}</td>
                    <td className="p-3">{r.tied}</td>
                    <td className="p-3">{r.noResult}</td>
                    <td className="p-3 font-black">{r.points}</td>
                    <td className="p-3 font-bold">{r.nrr.toFixed(3)}</td>
                  </tr>
                ))}
                {standings.length === 0 && (
                  <tr><td colSpan={9} className="p-6 text-center">Is tournament mein teams ya matches nahi mile.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 text-sm text-green-800">
          Win = 2 points • Tie = 1 point each • No Result = 1 point each.
          NRR completed innings ke runs aur overs se calculate hota hai.
        </p>
      </div>
    </main>
  );
}
