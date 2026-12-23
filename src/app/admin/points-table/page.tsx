"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { makeTournamentStandings } from "@/lib/tournamentStandings";

type Tournament = {
  id: string;
  name: string;
};

type Team = {
  id: string;
  name: string;
};

export default function AdminPointsTablePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/admin");
        return;
      }

      try {
        const [tournamentSnap, teamSnap, matchSnap] = await Promise.all([
          getDocs(collection(db, "tournaments")),
          getDocs(collection(db, "teams")),
          getDocs(collection(db, "matches")),
        ]);

        const tournamentData = tournamentSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as Tournament[];

        setTournaments(tournamentData);
        setTeams(
          teamSnap.docs.map((d) => ({
            id: d.id,
            name: String(d.data().name || "Unnamed Team"),
          }))
        );
        setMatches(
          matchSnap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }))
        );

        if (tournamentData.length) setSelected(tournamentData[0].id);
      } catch (error) {
        console.error("Points table load error:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const activeTournament = tournaments.find((t) => t.id === selected);

  const registeredTeams = useMemo(() => {
    if (!activeTournament) return [];
    const ids = (activeTournament as any).teams || [];
    return teams.filter((team) => ids.includes(team.id)).map((team) => team.name);
  }, [activeTournament, teams]);

  const standings = useMemo(() => {
    if (!activeTournament) return [];
    return makeTournamentStandings(
      matches,
      activeTournament.name,
      registeredTeams,
      activeTournament.id
    );
  }, [matches, activeTournament, registeredTeams]);

  if (loading) {
    return <main className="p-8 text-center">Loading points table...</main>;
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-green-800">Admin Points Table</h1>
            <p className="text-sm text-gray-600">Tournament standings and NRR</p>
          </div>
          <button
            onClick={() => router.push("/admin/dashboard")}
            className="rounded-lg bg-green-700 px-4 py-2 text-white"
          >
            Back to Dashboard
          </button>
        </div>

        <section className="mb-5 rounded-xl bg-white p-4 shadow-sm">
          <label className="mb-2 block font-semibold text-gray-700">
            Select Tournament
          </label>
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-800"
          >
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </section>

        <section className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="border-b p-4">
            <h2 className="text-lg font-bold text-green-800">
              {activeTournament?.name || "Points Table"}
            </h2>
          </div>

          {standings.length === 0 ? (
            <p className="p-6 text-center text-gray-500">
              Abhi standings dikhane ke liye registered teams ya completed matches nahi hain.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-green-800 text-white">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">Team</th>
                    <th className="p-3">P</th>
                    <th className="p-3">W</th>
                    <th className="p-3">L</th>
                    <th className="p-3">T</th>
                    <th className="p-3">NR</th>
                    <th className="p-3">Points</th>
                    <th className="p-3">NRR</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row: any, index: number) => (
                    <tr key={row.team || row.teamName || index} className="border-b">
                      <td className="p-3 font-semibold">{index + 1}</td>
                      <td className="p-3 font-semibold text-gray-800">
                        {row.team || row.teamName}
                      </td>
                      <td className="p-3">{row.played}</td>
                      <td className="p-3">{row.wins}</td>
                      <td className="p-3">{row.losses}</td>
                      <td className="p-3">{row.ties}</td>
                      <td className="p-3">{row.noResults}</td>
                      <td className="p-3 font-bold text-green-700">{row.points}</td>
                      <td className="p-3">{Number(row.nrr || 0).toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
