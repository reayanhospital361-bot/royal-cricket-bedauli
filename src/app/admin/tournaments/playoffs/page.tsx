"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { makeTournamentStandings } from "@/lib/tournamentStandings";

type Tournament = {
  id: string;
  name: string;
  format?: string;
  teams?: string[];
  groupCount?: number;
  qualifiersPerGroup?: number;
  overs?: number;
  venue?: string;
  startDate?: string;
  groups?: { name: string; teams: string[] }[];
};

type Team = {
  id: string;
  name: string;
  players?: string[];
};

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  teamAId?: string;
  teamBId?: string;
  tournament?: string;
  tournamentId?: string;
  groupName?: string;
  round?: string;
  status?: string;
  winner?: string;
  winnerTeam?: string;
  result?: string;
  fixtureGenerated?: boolean;
  overs?: number;
  venue?: string;
  inningsScores?: any;
  liveScore?: any;
};

function getWinner(match: Match): string {
  const winnerTeam = String(match.winnerTeam || "").toUpperCase();

  if (winnerTeam === "A") return match.teamA;
  if (winnerTeam === "B") return match.teamB;

  const winner = String(match.winner || "").trim();

  if (winner === match.teamA || winner === match.teamB) {
    return winner;
  }

  return "";
}

function nextRoundName(round: string, teamCount: number): string {
  const value = round.toLowerCase();

  if (value.includes("round of 16")) return "Quarter-final";
  if (value.includes("quarter")) return "Semi-final";
  if (value.includes("semi")) return "Final";

  if (teamCount > 8) return "Round of 16";
  if (teamCount > 4) return "Quarter-final";
  if (teamCount > 2) return "Semi-final";
  return "Final";
}

export default function TournamentPlayoffsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async user => {
      if (!user) {
        router.replace("/admin");
        return;
      }

      try {
        const [tournamentSnap, teamSnap, matchSnap] = await Promise.all([
          getDocs(collection(db, "tournaments")),
          getDocs(collection(db, "teams")),
          getDocs(collection(db, "publicMatches")),
        ]);

        const tournamentData = tournamentSnap.docs.map(d => ({
          id: d.id,
          ...d.data(),
        })) as Tournament[];

        setTournaments(tournamentData);
        setTeams(
          teamSnap.docs.map(d => ({
            id: d.id,
            ...d.data(),
          })) as Team[]
        );
        setMatches(
          matchSnap.docs.map(d => ({
            id: d.id,
            ...d.data(),
          })) as Match[]
        );

        if (tournamentData.length) {
          setSelected(tournamentData[0].id);
        }
      } catch (error) {
        console.error(error);
        setMessage("Data load nahi hua. Firebase Rules check karein.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const tournament = tournaments.find(t => t.id === selected);

  const tournamentMatches = useMemo(
    () => matches.filter(m => m.tournamentId === selected),
    [matches, selected]
  );

  const registeredTeams = useMemo(
    () => teams.filter(t => tournament?.teams?.includes(t.id)),
    [teams, tournament]
  );

  const groupNames = useMemo(() => {
    const names = new Set<string>();

    // Read group names saved in the tournament document.
    const savedGroups = Array.isArray(tournament?.groups)
      ? tournament.groups
      : [];

    savedGroups.forEach((group: any) => {
      if (group?.name) names.add(group.name);
    });

    // Also read group names from generated fixtures.
    tournamentMatches.forEach(m => {
      if (m.groupName) names.add(m.groupName);
    });

    // Fallback group names for older group tournaments.
    if (
      names.size === 0 &&
      tournament?.format === "Group"
    ) {
      const count = Math.max(2, Number(tournament.groupCount || 2));
      for (let i = 0; i < count; i++) {
        names.add(`Group ${String.fromCharCode(65 + i)}`);
      }
    }

    return Array.from(names).sort();
  }, [tournament, tournamentMatches]);

  const groupStandings = useMemo(() => {
    if (!tournament) return [];

    const savedGroups = Array.isArray(tournament.groups)
      ? tournament.groups
      : [];

    return groupNames.map(groupName => {
      const groupMatches = tournamentMatches.filter(
        m => m.groupName === groupName
      );

      const savedGroup = savedGroups.find(
        (g: any) => g.name === groupName
      );

      // Get team IDs from saved group data and fixtures.
      const groupTeamIds = new Set<string>(
        Array.isArray(savedGroup?.teams) ? savedGroup.teams : []
      );

      groupMatches.forEach(m => {
        if (m.teamAId) groupTeamIds.add(m.teamAId);
        if (m.teamBId) groupTeamIds.add(m.teamBId);
      });

      // Resolve IDs to registered team names.
      const groupTeamNames = Array.from(groupTeamIds)
        .map(id => registeredTeams.find(team => team.id === id)?.name)
        .filter((name): name is string => Boolean(name));

      // Fallback for fixtures that have names but no team IDs.
      groupMatches.forEach(m => {
        if (m.teamA && !groupTeamNames.includes(m.teamA)) {
          groupTeamNames.push(m.teamA);
        }
        if (m.teamB && !groupTeamNames.includes(m.teamB)) {
          groupTeamNames.push(m.teamB);
        }
      });

      const rows = makeTournamentStandings(
        groupMatches,
        tournament.name,
        groupTeamNames,
        tournament.id
      );

      return { name: groupName, rows };
    });
  }, [tournament, tournamentMatches, groupNames, registeredTeams]);

  async function createFixture(
    teamA: Team,
    teamB: Team,
    round: string,
    fixtureNumber: number
  ) {
    if (!tournament) return;

    const matchRef = doc(collection(db, "publicMatches"));

    const data = {
      teamA: teamA.name,
      teamB: teamB.name,
      teamAId: teamA.id,
      teamBId: teamB.id,
      teamAPlayers: teamA.players || [],
      teamBPlayers: teamB.players || [],
      matchDate: tournament.startDate || "",
      overs: tournament.overs || 10,
      venue: tournament.venue || "",
      tournament: tournament.name,
      tournamentId: tournament.id,
      groupName: "",
      round,
      fixtureGenerated: true,
      fixtureNumber,
      status: "Upcoming",
      liveScore: {
        runs: 0,
        wickets: 0,
        balls: 0,
        innings: 1,
      },
      livePlayers: {},
      scoreHistory: [],
      inningsScores: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(matchRef, data);

    await setDoc(doc(db, "publicMatches", matchRef.id), {
      ...data,
      id: matchRef.id,
      updatedAt: serverTimestamp(),
    });
  }

  async function generateGroupSemiFinals() {
    if (!tournament) return;

    if (groupStandings.length !== 8) {
      setMessage("Quarter-Final ke liye Group A se H tak 8 groups zaroori hain.");
      return;
    }

    const qualifiers: { group: string; team: Team }[] = [];

    for (const group of groupStandings) {
      const top = group.rows[0];
      if (!top) {
        setMessage(`${group.name} ka result abhi available nahi hai.`);
        return;
      }

      const teamName = String(top.team || "");
      const team = registeredTeams.find(t => t.name === teamName);

      if (!team) {
        setMessage(`${group.name} ki winning team nahi mili.`);
        return;
      }

      qualifiers.push({ group: group.name, team });
    }

    const existing = tournamentMatches.some(m =>
      ["Quarter-Final", "Quarter Final", "Semi-Final", "Final"].includes(
        String(m.round || "")
      )
    );

    if (existing) {
      setMessage("Playoff fixtures pehle se maujood hain. Duplicate nahi banaye gaye.");
      return;
    }

    const pairs: [Team, Team][] = [
      [qualifiers[0].team, qualifiers[1].team],
      [qualifiers[2].team, qualifiers[3].team],
      [qualifiers[4].team, qualifiers[5].team],
      [qualifiers[6].team, qualifiers[7].team],
    ];

    setSaving(true);
    setMessage("");

    try {
      for (let i = 0; i < pairs.length; i++) {
        await createFixture(
          pairs[i][0],
          pairs[i][1],
          "Quarter-Final",
          i + 1
        );
      }

      await updateDoc(doc(db, "tournaments", tournament.id), {
        quarterFinalsGenerated: true,
        updatedAt: serverTimestamp(),
      });

      setMessage("4 Quarter-Final fixtures successfully generated!");
      await refreshMatches();
    } catch (error) {
      console.error(error);
      setMessage("Quarter-Final generation error.");
    } finally {
      setSaving(false);
    }
  }
  async function generateNextKnockoutRound() {
    if (!tournament) return;

    setSaving(true);
    setMessage("");

    try {
      const normalizeRound = (value: string) =>
        String(value || "").toLowerCase().replace(/[\s-]/g, "");

      const roundMatches = (round: string) =>
        tournamentMatches.filter(
          (m) => normalizeRound(String(m.round || "")) === normalizeRound(round)
        );

      const completed = (m: Match) =>
        String(m.status || "").toLowerCase() === "completed" &&
        Boolean(getWinner(m));

      const resolveTeam = (winnerName: string) =>
        registeredTeams.find(
          (team) =>
            team.name === winnerName ||
            team.id === winnerName
        );

      const quarterFinals = roundMatches("Quarter-Final");

      if (quarterFinals.length !== 4) {
        setMessage("Pehle Group Standings se 4 Quarter-Final fixtures generate kijiye.");
        return;
      }

      if (quarterFinals.some((m) => !completed(m))) {
        setMessage("Sabhi 4 Quarter-Final matches complete hone aur winners save hone ke baad Semi-Finals generate honge.");
        return;
      }

      const semiFinals = roundMatches("Semi-Final");

      if (semiFinals.length === 0) {
        const winners = quarterFinals.map((m) => resolveTeam(getWinner(m)));

        if (winners.some((team) => !team)) {
          setMessage("Quarter-Final winner team registered teams mein nahi mili. Team names check kijiye.");
          return;
        }

        await createFixture(winners[0]!, winners[1]!, "Semi-Final", 1);
        await createFixture(winners[2]!, winners[3]!, "Semi-Final", 2);

        await refreshMatches();
        setMessage("Dono Semi-Final fixtures successfully generate ho gaye!");
        return;
      }

      if (semiFinals.length !== 2) {
        setMessage("Semi-Final fixtures ki sankhya 2 honi chahiye. Duplicate fixtures check kijiye.");
        return;
      }

      if (semiFinals.some((m) => !completed(m))) {
        setMessage("Dono Semi-Final matches complete hone ke baad Final generate hoga.");
        return;
      }

      const existingFinal = roundMatches("Final");

      if (existingFinal.length > 0) {
        const finalMatch = existingFinal[0];
        if (completed(finalMatch)) {
          setMessage("Final complete hai! Champion: " + getWinner(finalMatch));
        } else {
          setMessage("Final fixture pehle se generate hai. Final match complete kijiye.");
        }
        return;
      }

      const finalists = semiFinals.map((m) => resolveTeam(getWinner(m)));

      if (finalists.some((team) => !team)) {
        setMessage("Semi-Final winner team registered teams mein nahi mili. Team names check kijiye.");
        return;
      }

      await createFixture(finalists[0]!, finalists[1]!, "Final", 1);
      await refreshMatches();
      setMessage("Final fixture successfully generate ho gaya! Final winner Champion banega.");
    } catch (error) {
      console.error("Knockout progression error:", error);
      setMessage("Knockout round generate nahi hua. Please dobara try kijiye.");
    } finally {
      setSaving(false);
    }
  }

  async function refreshMatches() {
    const snap = await getDocs(collection(db, "publicMatches"));

    setMatches(
      snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
      })) as Match[]
    );
  }

  if (loading) {
    return <main className="p-8 text-center">Loading playoffs...</main>;
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-green-800">
              Tournament Playoffs
            </h1>
            <p className="text-sm text-gray-600">
              Group Qualifiers and Knockout Bracket
            </p>
          </div>

          <button
            onClick={() => router.push("/admin/tournaments")}
            className="rounded-lg bg-green-700 px-4 py-2 text-white"
          >
            Back to Tournaments
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-green-800">
            {message}
          </div>
        )}

        <section className="mb-6 rounded-xl bg-white p-4 shadow-sm">
          <label className="mb-2 block font-semibold">
            Select Tournament
          </label>

          <select
            value={selected}
            onChange={e => setSelected(e.target.value)}
            className="w-full rounded-lg border bg-white p-3"
          >
            {tournaments.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.format || "League"})
              </option>
            ))}
          </select>
        </section>

        {tournament && (
          <>
            <section className="mb-6 rounded-xl bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-lg font-bold text-green-800">
                Tournament Summary
              </h2>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-green-50 p-3">
                  <p className="text-sm text-gray-600">Registered Teams</p>
                  <p className="text-2xl font-bold">{registeredTeams.length}</p>
                </div>
                <div className="rounded-lg bg-green-50 p-3">
                  <p className="text-sm text-gray-600">Total Fixtures</p>
                  <p className="text-2xl font-bold">{tournamentMatches.length}</p>
                </div>
                <div className="rounded-lg bg-green-50 p-3">
                  <p className="text-sm text-gray-600">Completed Matches</p>
                  <p className="text-2xl font-bold">
                    {tournamentMatches.filter(m => m.status === "Completed").length}
                  </p>
                </div>
              </div>
            </section>

            {tournament.format === "Group" && (
              <>
                <h2 className="mb-3 text-xl font-bold text-green-800">
                  Group Standings
                </h2>

                {groupStandings.length === 0 ? (
                  <p className="mb-5 rounded-lg bg-white p-5 text-gray-600">
                    Group fixtures generate hone ke baad standings yahan dikhenge.
                  </p>
                ) : (
                  <div className="mb-6 grid gap-4 md:grid-cols-2">
                    {groupStandings.map(group => (
                      <section
                        key={group.name}
                        className="overflow-x-auto rounded-xl bg-white p-4 shadow-sm"
                      >
                        <h3 className="mb-3 font-bold text-green-800">
                          {group.name}
                        </h3>

                        <table className="w-full text-left text-sm">
                          <thead className="bg-green-800 text-white">
                            <tr>
                              <th className="p-2">Team</th>
                              <th className="p-2">P</th>
                              <th className="p-2">W</th>
                              <th className="p-2">Points</th>
                              <th className="p-2">NRR</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(group.rows as any[]).map((row, i) => (
                              <tr key={row.team || i} className="border-b">
                                <td className="p-2">{row.team || row.teamName}</td>
                                <td className="p-2">{row.played}</td>
                                <td className="p-2">{row.wins}</td>
                                <td className="p-2 font-bold">{row.points}</td>
                                <td className="p-2">
                                  {Number(row.nrr || 0).toFixed(3)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </section>
                    ))}
                  </div>
                )}

                <button
                  disabled={saving || tournamentMatches.some(m =>
                    m.round === "Semi-final"
                  )}
                  onClick={generateGroupSemiFinals}
                  className="mb-6 rounded-lg bg-green-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Generating..." : "Generate Quarter-Finals from Group Standings"}
                </button>
              </>
            )}

            {tournament.format === "Knockout" && (
              <section className="mb-6 rounded-xl bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-lg font-bold text-green-800">
                  Knockout Bracket
                </h2>

                <div className="space-y-3">
                  {Array.from(
                    new Set(tournamentMatches.map(m => m.round).filter(Boolean))
                  ).map(round => {
                    const roundMatches = tournamentMatches.filter(
                      m => m.round === round
                    );

                    return (
                      <div key={round} className="rounded-lg border p-3">
                        <h3 className="mb-2 font-bold">{round}</h3>
                        {roundMatches.map(m => (
                          <p key={m.id} className="py-1 text-sm">
                            {m.teamA} vs {m.teamB}
                            <span className="ml-2 text-gray-500">
                              {m.status || "Upcoming"}
                            </span>
                            {m.status === "Completed" && (
                              <span className="ml-2 font-semibold text-green-700">
                                Winner: {getWinner(m) || "Check scorecard"}
                              </span>
                            )}
                          </p>
                        ))}
                      </div>
                    );
                  })}
                </div>

                <button
                  disabled={saving}
                  onClick={generateNextKnockoutRound}
                  className="mt-4 rounded-lg bg-green-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Generating..." : "Generate Next Knockout Round"}
                </button>
              </section>
            )}

            {tournament.format === "Group" && (
              <section className="mb-6 rounded-xl bg-white p-5 shadow-sm">
                <h2 className="mb-3 font-bold text-green-800">
                  Group Playoff Progress
                </h2>

                {tournamentMatches
                  .filter(m => m.round === "Semi-final" || m.round === "Final")
                  .map(m => (
                    <p key={m.id} className="border-b py-2 text-sm">
                      {m.round}: {m.teamA} vs {m.teamB} — {m.status}
                      {m.status === "Completed" && ` — Winner: ${getWinner(m) || "Not found"}`}
                    </p>
                  ))}

                <p className="mt-3 text-sm text-gray-600">
                  Semi-finals complete hone ke baad Final banane ke liye
                  Next Knockout Round button ka istemal karein.
                </p>

                <button
                  disabled={saving}
                  onClick={generateNextKnockoutRound}
                  className="mt-3 rounded-lg bg-green-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                >
                  Generate Next Knockout Round from Quarter-Final Winners
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
