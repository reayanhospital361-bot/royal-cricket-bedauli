"use client";

import { publishMatch, removePublicMatch } from "@/lib/publicMatches";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { useRouter } from "next/navigation";

type Team = {
  id: string;
  name: string;
  players: string[];
};

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  matchDate: string;
  overs?: number;
  venue: string;
  tournament: string;
  status: string;
};

export default function MatchesPage() {
  const router = useRouter();

  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [teamAId, setTeamAId] = useState("");
  const [teamBId, setTeamBId] = useState("");
  const [matchDate, setMatchDate] = useState("");
  const [overs, setOvers] = useState(10);
  const [deletingId, setDeletingId] = useState("");
  const [venue, setVenue] = useState("");
  const [tournament, setTournament] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData() {
    const teamQuery = query(
      collection(db, "teams"),
      orderBy("createdAt", "desc")
    );

    const matchQuery = query(
      collection(db, "matches"),
      orderBy("createdAt", "desc")
    );

    const [teamSnapshot, matchSnapshot] = await Promise.all([
      getDocs(teamQuery),
      getDocs(matchQuery),
    ]);

    setTeams(
      teamSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      })) as Team[]
    );

    setMatches(
      matchSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      })) as Match[]
    );
  }

  async function handleDelete(matchId: string) {
    if (!window.confirm("Kya aap is match ko permanently delete karna chahte hain? Score history bhi delete hogi.")) return;

    setDeletingId(matchId);
    setMessage("");
    try {
      await deleteDoc(doc(db, "matches", matchId));
      await removePublicMatch(matchId);
      setMessage("Match successfully deleted!");
      await loadData();
    } catch (error) {
      console.error(error);
      setMessage("Match delete nahi hua. Firebase Rules check karein.");
    } finally {
      setDeletingId("");
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/admin");
        return;
      }

      try {
        await loadData();
      } catch (error) {
        console.error(error);
        setMessage("Data load nahi hua. Firebase Rules check karein.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const selectedA = teams.find((team) => team.id === teamAId);
  const selectedB = teams.find((team) => team.id === teamBId);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedA || !selectedB) {
      setMessage("Dono teams select karein.");
      return;
    }

    if (teamAId === teamBId) {
      setMessage("Dono teams alag honi chahiye.");
      return;
    }

    if (
      !Array.isArray(selectedA.players) ||
      !Array.isArray(selectedB.players) ||
      selectedA.players.length !== 11 ||
      selectedB.players.length !== 11
    ) {
      setMessage("Dono teams mein exactly 11 saved players hone chahiye.");
      return;
    }

    if (!matchDate) {
      setMessage("Match date select karein.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const savedMatch = await addDoc(collection(db, "matches"), {
        teamA: selectedA.name,
        teamB: selectedB.name,
        teamAId: selectedA.id,
        teamBId: selectedB.id,
        teamAPlayers: selectedA.players,
        teamBPlayers: selectedB.players,
        matchDate,
        overs,
        venue: venue.trim(),
        tournament: tournament.trim(),
        status: "Upcoming",
        liveScore: {
          runs: 0,
          wickets: 0,
          balls: 0,
          innings: 1,
        },
        livePlayers: {
          striker: "",
          nonStriker: "",
          bowler: "",
        },
        scoreHistory: [],
        createdAt: serverTimestamp(),
      });
      await publishMatch(savedMatch.id);

      setTeamAId("");
      setTeamBId("");
      setMatchDate("");
      setOvers(10);
      setVenue("");
      setTournament("");
      setMessage("Match Successfully Saved!");

      await loadData();
    } catch (error) {
      console.error(error);
      setMessage("Match save nahi hua. Firebase Rules check karein.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-green-950 p-6 text-white">
        Loading Matches...
      </main>
    );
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

      <h2 className="mb-6 text-xl font-bold">Match Management</h2>

      <section className="mx-auto max-w-xl space-y-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl bg-green-900 p-5"
        >
          <h3 className="text-xl font-bold text-yellow-400">
            Create New Match
          </h3>

          <label className="block">
            Team A
            <select
              value={teamAId}
              onChange={(e) => setTeamAId(e.target.value)}
              required
              className="mt-2 w-full rounded-lg bg-white p-3 text-black"
            >
              <option value="">Select Team A</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>

          {selectedA && (
            <p className="text-sm text-green-200">
              {selectedA.players?.length || 0} players selected
            </p>
          )}

          <label className="block">
            Team B
            <select
              value={teamBId}
              onChange={(e) => setTeamBId(e.target.value)}
              required
              className="mt-2 w-full rounded-lg bg-white p-3 text-black"
            >
              <option value="">Select Team B</option>
              {teams
                .filter((team) => team.id !== teamAId)
                .map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
            </select>
          </label>

          {selectedB && (
            <p className="text-sm text-green-200">
              {selectedB.players?.length || 0} players selected
            </p>
          )}

          <label className="block">
            Match Date
            <input
              type="date"
              value={matchDate}
              onChange={(e) => setMatchDate(e.target.value)}
              required
              className="mt-2 w-full rounded-lg bg-white p-3 text-black"
            />
          </label>

          <label className="block">
            Match Overs
            <select value={overs} onChange={(e) => setOvers(Number(e.target.value))}
              className="mt-2 w-full rounded-lg bg-white p-3 text-black">
              <option value={10}>10 Overs</option>
              <option value={15}>15 Overs</option>
              <option value={20}>20 Overs</option>
            </select>
          </label>

          <label className="block">
            Tournament
            <input
              value={tournament}
              onChange={(e) => setTournament(e.target.value)}
              placeholder="Tournament name"
              className="mt-2 w-full rounded-lg bg-white p-3 text-black"
            />
          </label>

          <label className="block">
            Venue
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Ground / Stadium"
              className="mt-2 w-full rounded-lg bg-white p-3 text-black"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-yellow-400 p-3 font-bold text-green-950 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Create Match"}
          </button>

          {message && (
            <p className="rounded-lg bg-green-800 p-3 text-center">
              {message}
            </p>
          )}
        </form>

        <div className="space-y-3">
          <h3 className="text-xl font-bold text-yellow-400">
            Saved Matches
          </h3>

          {matches.map((match) => (
            <div key={match.id} className="rounded-xl bg-green-900 p-4">
              <h4 className="text-lg font-bold text-yellow-300">
                {match.teamA} vs {match.teamB}
              </h4>
              <p className="mt-2 text-sm text-gray-300">
                Date: {match.matchDate}
              </p>
              <p className="text-sm text-gray-300">
                Tournament: {match.tournament || "Not specified"}
              </p>
              <p className="text-sm text-gray-300">
                Status: {match.status}
              </p>
            <p className="text-sm text-gray-300">
              Overs: {match.overs || 10} Overs
            </p>
            <p className="text-sm text-gray-300">
              Venue: {match.venue || "Not specified"}
            </p>
            <button type="button" onClick={() => handleDelete(match.id)}
              disabled={deletingId === match.id}
              className="mt-3 w-full rounded-lg bg-red-600 p-3 font-bold text-white disabled:opacity-50">
              {deletingId === match.id ? "Deleting..." : "Delete Match"}
            </button>
            </div>
          ))}

          {matches.length === 0 && (
            <p className="rounded-lg bg-green-900 p-4">
              Abhi koi match nahi hai.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
