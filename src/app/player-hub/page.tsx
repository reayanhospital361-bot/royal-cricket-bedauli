"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Team = {
  id: string;
  name: string;
  players?: string[];
};

type Ball = {
  striker?: string;
  bowler?: string;
  batterRuns?: number;
  bowlerWicket?: boolean | string;
};

type Match = {
  teamA?: string;
  teamB?: string;
  teamAId?: string;
  teamBId?: string;
  status?: string;
  scoreHistory?: Ball[];
};

type Player = {
  name: string;
  team: string;
  matches: number;
  runs: number;
  wickets: number;
};

export default function PlayerHubPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stopTeams = onSnapshot(collection(db, "teams"), (snapshot) => {
      setTeams(snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Team, "id">),
      })));
      setLoading(false);
    }, () => setLoading(false));

    const stopMatches = onSnapshot(collection(db, "publicMatches"), (snapshot) => {
      setMatches(snapshot.docs.map((d) => d.data() as Match));
    });

    return () => {
      stopTeams();
      stopMatches();
    };
  }, []);

  const players = useMemo(() => {
    const result: Player[] = [];

    teams.forEach((team) => {
      (team.players || []).forEach((rawName) => {
        const name = String(rawName || "").trim();
        if (!name) return;

        const teamMatches = matches.filter((m) =>
          m.teamAId === team.id ||
          m.teamBId === team.id ||
          m.teamA === team.name ||
          m.teamB === team.name
        );

        const completedMatches = teamMatches.filter(
          (m) => String(m.status || "").toLowerCase() === "completed"
        );

        let runs = 0;
        let wickets = 0;

        completedMatches.forEach((match) => {
          (match.scoreHistory || []).forEach((ball) => {
            if (String(ball.striker || "").trim().toLowerCase() === name.toLowerCase()) {
              runs += Number(ball.batterRuns || 0);
            }

            if (
              String(ball.bowler || "").trim().toLowerCase() === name.toLowerCase() &&
              Boolean(ball.bowlerWicket)
            ) {
              wickets += 1;
            }
          });
        });

        result.push({
          name,
          team: team.name,
          matches: completedMatches.length,
          runs,
          wickets,
        });
      });
    });

    return result.sort((a, b) => b.runs - a.runs);
  }, [teams, matches]);

  const filtered = players.filter((p) =>
    `${p.name} ${p.team}`.toLowerCase().includes(search.toLowerCase())
  );

  const totalRuns = players.reduce((sum, p) => sum + p.runs, 0);
  const totalWickets = players.reduce((sum, p) => sum + p.wickets, 0);
  const topBatter = [...players].sort((a, b) => b.runs - a.runs)[0];
  const topBowler = [...players].sort((a, b) => b.wickets - a.wickets)[0];

  return (
    <main className="min-h-screen bg-gray-50 text-gray-800">
      <header className="bg-[#009270] px-4 py-6 text-white shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-green-100">
              ROYAL CRICKET BEDAULI
            </p>
            <h1 className="mt-1 text-3xl font-black">Player Career Hub</h1>
            <p className="mt-1 text-sm text-green-50">
              Bedauli • Kapilvastu • Nepal
            </p>
          </div>
          <span className="text-5xl">🏏</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["PLAYERS", players.length],
            ["TEAMS", teams.length],
            ["TOTAL RUNS", totalRuns],
            ["TOTAL WICKETS", totalWickets],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-green-100 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold text-gray-500">{label}</p>
              <p className="mt-2 text-3xl font-black text-[#009270]">{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold tracking-wider text-amber-600">TOP RUN SCORER</p>
            <h2 className="mt-2 text-xl font-black">{topBatter?.name || "Not available"}</h2>
            <p className="mt-1 text-sm text-gray-500">{topBatter?.team || "Player"}</p>
            <p className="mt-3 text-3xl font-black text-[#009270]">{topBatter?.runs || 0} Runs</p>
          </div>

          <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold tracking-wider text-[#009270]">TOP WICKET TAKER</p>
            <h2 className="mt-2 text-xl font-black">{topBowler?.name || "Not available"}</h2>
            <p className="mt-1 text-sm text-gray-500">{topBowler?.team || "Player"}</p>
            <p className="mt-3 text-3xl font-black text-[#009270]">{topBowler?.wickets || 0} Wickets</p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-xl font-extrabold">Player Career Statistics</h2>
          <p className="mt-1 text-sm text-gray-500">
            Statistics calculated from saved completed-match score history.
          </p>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player or team..."
            className="mt-5 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#009270]"
          />

          {loading ? (
            <p className="py-10 text-center text-gray-500">Loading statistics...</p>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-gray-500">No players found.</p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-green-50 text-[#007a5e]">
                  <tr>
                    <th className="rounded-l-lg p-3">Player</th>
                    <th className="p-3">Team</th>
                    <th className="p-3 text-center">Matches</th>
                    <th className="p-3 text-center">Runs</th>
                    <th className="rounded-r-lg p-3 text-center">Wickets</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((player, index) => (
                    <tr key={`${player.team}-${player.name}-${index}`} className="border-b border-gray-100">
                      <td className="p-3 font-bold">
                        <Link
                          href={`/player-hub/${encodeURIComponent(`${player.team}__${player.name}`)}`}
                          className="text-[#009270] hover:underline"
                        >
                          {player.name} →
                        </Link>
                      </td>
                      <td className="p-3 text-gray-600">{player.team}</td>
                      <td className="p-3 text-center">{player.matches}</td>
                      <td className="p-3 text-center font-extrabold text-[#009270]">{player.runs}</td>
                      <td className="p-3 text-center font-extrabold text-amber-600">{player.wickets}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-5 text-center">
          <Link href="/" className="inline-block rounded-lg bg-[#009270] px-6 py-3 font-bold text-white">
            Back to Home
          </Link>
        </div>
      </section>

      <footer className="mt-8 bg-[#007a5e] px-4 py-5 text-center text-sm text-white">
        © 2026 Royal Cricket Bedauli • Bedauli, Kapilvastu, Nepal
      </footer>
    </main>
  );
}
