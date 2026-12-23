"use client";

import { notifyPlayerOfMatch } from "@/lib/cricket-alerts";


import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { useRouter } from "next/navigation";

type Ball = {
  label?: string;
  runs?: number;
  wicket?: boolean;
  legal?: boolean;
  striker?: string;
  nonStriker?: string;
  bowler?: string;
  battingTeam?: string;
};

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  status?: string;
  scoreHistory?: Ball[];
  liveScore?: {
    runs: number;
    wickets: number;
    balls: number;
    innings: number;
  };
};

type BatterStats = {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
};

type BowlerStats = {
  name: string;
  runs: number;
  wickets: number;
  balls: number;
};

export default function ScorecardsPage() {
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/admin");
        return;
      }

      try {
        const q = query(
          collection(db, "matches"),
          orderBy("createdAt", "desc")
        );

        const snapshot = await getDocs(q);

        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as Match[];

        setMatches(data);
      } catch (error) {
        console.error(error);
        setMessage("Matches load nahi hue.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const match = matches.find((item) => item.id === selectedId);

  function getStats(teamCode: string) {
    const history = (match?.scoreHistory || []).filter(
      (ball) => ball.battingTeam === teamCode
    );

    const batters: Record<string, BatterStats> = {};
    const bowlers: Record<string, BowlerStats> = {};

    let totalRuns = 0;
    let totalWickets = 0;
    let totalBalls = 0;
    let batterRuns = 0;
    let cumulativeRuns = 0;
    let cumulativeWickets = 0;

    const fallOfWickets: string[] = [];

    history.forEach((ball) => {
      const runs = Number(ball.runs || 0);
      const legal = ball.legal !== false;
      const wicket = Boolean(ball.wicket);
      const isWide = ball.label === "Wide";

      totalRuns += runs;
      cumulativeRuns += runs;

      if (legal) totalBalls++;

      if (wicket) {
        totalWickets++;
        cumulativeWickets++;
        fallOfWickets.push(
          `${cumulativeWickets}-${cumulativeRuns} (${ball.striker || "Batsman"})`
        );
      }

      if (ball.striker) {
        if (!batters[ball.striker]) {
          batters[ball.striker] = {
            name: ball.striker,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
          };
        }

        const batter = batters[ball.striker];

        if (!isWide) {
          batter.runs += runs;
          batterRuns += runs;

          if (runs === 4) batter.fours++;
          if (runs === 6) batter.sixes++;
        }

        if (legal) batter.balls++;
      }

      if (ball.bowler) {
        if (!bowlers[ball.bowler]) {
          bowlers[ball.bowler] = {
            name: ball.bowler,
            runs: 0,
            wickets: 0,
            balls: 0,
          };
        }

        const bowler = bowlers[ball.bowler];

        bowler.runs += runs;

        if (legal) bowler.balls++;
        if (wicket) bowler.wickets++;
      }
    });

    return {
      batters: Object.values(batters),
      bowlers: Object.values(bowlers),
      totalRuns,
      totalWickets,
      totalBalls,
      extras: Math.max(0, totalRuns - batterRuns),
      fallOfWickets,
    };
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-green-950 p-6 text-white">
        Loading Scorecards...
      </main>
    );
  }

  const statsA = match ? getStats("A") : null;
  const statsB = match ? getStats("B") : null;

  function overs(balls: number) {
    return `${Math.floor(balls / 6)}.${balls % 6}`;
  }

  function strikeRate(runs: number, balls: number) {
    return balls > 0 ? ((runs / balls) * 100).toFixed(2) : "0.00";
  }

  function economy(runs: number, balls: number) {
    return balls > 0 ? ((runs * 6) / balls).toFixed(2) : "0.00";
  }

  return (
    <main className="min-h-screen bg-green-950 p-6 text-white">
      <button
        onClick={() => router.push("/admin/dashboard")}
        className="mb-6 rounded-lg bg-green-800 px-4 py-2"
      >
        ← Dashboard
      </button>

      <h1 className="mb-2 text-3xl font-black text-yellow-400">
        ROYAL CRICKET BEDAULI
      </h1>

      <h2 className="mb-6 text-xl font-bold">Professional Scorecard</h2>

      <section className="mx-auto max-w-3xl space-y-5">
        <label className="block">
          Select Match
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="mt-2 w-full rounded-lg bg-white p-3 text-black"
          >
            <option value="">Select Match</option>
            {matches.map((item) => (
              <option key={item.id} value={item.id}>
                {item.teamA} vs {item.teamB}
              </option>
            ))}
          </select>
        </label>

        {message && (
          <p className="rounded-lg bg-red-800 p-3">{message}</p>
        )}

        {match && (
          <>
            <div className="rounded-2xl bg-green-900 p-5 text-center">
              <h3 className="text-xl font-bold text-yellow-400">
                {match.teamA} vs {match.teamB}
              </h3>
              <p className="mt-2 text-sm text-gray-300">
                Match Status: {match.status || "Upcoming"}
              </p>
            </div>

            {[{ name: match.teamA, stats: statsA },
              { name: match.teamB, stats: statsB }].map((team) => (
              <div key={team.name} className="space-y-4 rounded-2xl bg-green-900 p-5">
                <h3 className="text-xl font-bold text-yellow-400">
                  {team.name}
                </h3>

                <div className="rounded-lg bg-green-800 p-3 text-center">
                  <p className="text-3xl font-black text-yellow-400">
                    {team.stats?.totalRuns || 0}/{team.stats?.totalWickets || 0}
                  </p>
                  <p className="text-sm">
                    Overs: {overs(team.stats?.totalBalls || 0)}
                  </p>
                  <p className="text-sm">
                    Extras: {team.stats?.extras || 0}
                  </p>
                </div>

                <div>
                  <h4 className="mb-2 font-bold text-yellow-300">
                    Batting
                  </h4>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-green-700 text-yellow-200">
                        <tr>
                          <th className="p-2">Batsman</th>
                          <th className="p-2">R</th>
                          <th className="p-2">B</th>
                          <th className="p-2">4s</th>
                          <th className="p-2">6s</th>
                          <th className="p-2">SR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {team.stats?.batters.map((player) => (
                          <tr key={player.name} className="border-b border-green-800">
                            <td className="p-2">{player.name}</td>
                            <td className="p-2">{player.runs}</td>
                            <td className="p-2">{player.balls}</td>
                            <td className="p-2">{player.fours}</td>
                            <td className="p-2">{player.sixes}</td>
                            <td className="p-2">
                              {strikeRate(player.runs, player.balls)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {team.stats?.batters.length === 0 && (
                    <p className="text-sm text-gray-300">
                      Abhi batting data available nahi hai.
                    </p>
                  )}
                </div>

                <div>
                  <h4 className="mb-2 font-bold text-yellow-300">
                    Bowling
                  </h4>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-green-700 text-yellow-200">
                        <tr>
                          <th className="p-2">Bowler</th>
                          <th className="p-2">O</th>
                          <th className="p-2">R</th>
                          <th className="p-2">W</th>
                          <th className="p-2">Econ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {team.stats?.bowlers.map((player) => (
                          <tr key={player.name} className="border-b border-green-800">
                            <td className="p-2">{player.name}</td>
                            <td className="p-2">{overs(player.balls)}</td>
                            <td className="p-2">{player.runs}</td>
                            <td className="p-2">{player.wickets}</td>
                            <td className="p-2">
                              {economy(player.runs, player.balls)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {team.stats?.bowlers.length === 0 && (
                    <p className="text-sm text-gray-300">
                      Abhi bowling data available nahi hai.
                    </p>
                  )}
                </div>

                <div>
                  <h4 className="mb-2 font-bold text-yellow-300">
                    Fall of Wickets
                  </h4>
                  {team.stats?.fallOfWickets.length ? (
                    <p className="text-sm">
                      {team.stats.fallOfWickets.join(" | ")}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-300">
                      No wickets recorded.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </>
        )}

        {matches.length === 0 && (
          <p className="rounded-lg bg-green-900 p-4">
            Pehle Match Management mein match create karein.
          </p>
        )}
      </section>
    </main>
  );
}
