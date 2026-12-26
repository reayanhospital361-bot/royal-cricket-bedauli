"use client";

import { notifyTournamentWinner } from "@/lib/cricket-alerts";


import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  setDoc,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import {
  createGroupStage,
  createLeagueFixtures,
  createKnockoutFixtures,
  type TournamentTeam,
} from "@/lib/tournamentAutomation";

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
  groupCount?: number;
  qualifiersPerGroup?: number;
  createdAt?: unknown;
  fixturesGenerated?: boolean;
};

type Team = TournamentTeam;

export default function TournamentsPage() {
  const router = useRouter();

  const [items, setItems] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [name, setName] = useState("");
  const [season, setSeason] = useState("");
  const [venue, setVenue] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("Upcoming");
  const [format, setFormat] = useState("League");
  const [overs, setOvers] = useState(10);
  const [groupCount, setGroupCount] = useState(2);
  const [qualifiers, setQualifiers] = useState(2);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [editId, setEditId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let stopData: (() => void) | undefined;

    const stopAuth = onAuthStateChanged(auth, async user => {
      if (!user) {
        router.replace("/admin");
        return;
      }

      try {
        const teamSnap = await getDocs(collection(db, "teams"));

        setTeams(
          teamSnap.docs.map(d => ({
            id: d.id,
            ...d.data(),
          })) as Team[]
        );

        stopData = onSnapshot(
          query(collection(db, "tournaments"), orderBy("createdAt", "desc")),
          snap => {
            setItems(
              snap.docs.map(d => ({
                id: d.id,
                ...d.data(),
              })) as Tournament[]
            );
            setLoading(false);
          },
          error => {
            console.error(error);
            setMessage("Tournament data load nahi hua.");
            setLoading(false);
          }
        );
      } catch (error) {
        console.error(error);
        setMessage("Data load error. Firebase Rules check karein.");
        setLoading(false);
      }
    });

    return () => {
      stopAuth();
      stopData?.();
    };
  }, [router]);

  function reset() {
    setName("");
    setSeason("");
    setVenue("");
    setStartDate("");
    setEndDate("");
    setStatus("Upcoming");
    setFormat("League");
    setOvers(10);
    setGroupCount(2);
    setQualifiers(2);
    setSelectedTeams([]);
    setEditId("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim()) {
      setMessage("Tournament name zaroori hai.");
      return;
    }

    if (selectedTeams.length < 2) {
      setMessage("Kam se kam 2 teams select karein.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const data = {
        name: name.trim(),
        season: season.trim(),
        venue: venue.trim(),
        startDate,
        endDate,
        status,
        format,
        overs,
        teams: selectedTeams,
        groupCount: format === "Group" ? groupCount : 0,
        qualifiersPerGroup: format === "Group" ? qualifiers : 0,
        updatedAt: serverTimestamp(),
      };

      if (editId) {
        await updateDoc(doc(db, "tournaments", editId), data);
        setMessage("Tournament successfully updated!");
      } else {
        await addDoc(collection(db, "tournaments"), {
          ...data,
          fixturesGenerated: false,
          createdAt: serverTimestamp(),
        });
        setMessage("Tournament successfully created!");
      }

      reset();
    } catch (error) {
      console.error(error);
      setMessage("Save error. Firebase Rules check karein.");
    } finally {
      setSaving(false);
    }
  }

  function edit(item: Tournament) {
    setEditId(item.id);
    setName(item.name);
    setSeason(item.season || "");
    setVenue(item.venue || "");
    setStartDate(item.startDate || "");
    setEndDate(item.endDate || "");
    setStatus(item.status || "Upcoming");
    setFormat(item.format || "League");
    setOvers(item.overs || 10);
    setGroupCount(item.groupCount || 2);
    setQualifiers(item.qualifiersPerGroup || 2);
    setSelectedTeams(item.teams || []);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id: string) {
    if (!confirm("Tournament delete karna hai? Iske fixtures aur matches alag se delete nahi honge.")) return;

    try {
      await deleteDoc(doc(db, "tournaments", id));
      setMessage("Tournament deleted.");

      if (editId === id) reset();
    } catch (error) {
      console.error(error);
      setMessage("Delete error. Firebase Rules check karein.");
    }
  }

  async function generateFixtures(item: Tournament) {
    if (!item.teams || item.teams.length < 2) {
      setMessage("Is tournament mein kam se kam 2 teams honi chahiye.");
      return;
    }

    if (item.format === "Group" && item.teams.length < (item.groupCount || 2)) {
      setMessage("Har group ke liye kam se kam ek team honi chahiye.");
      return;
    }

    if (!confirm("Is tournament ke fixtures generate karein?")) return;

    setSaving(true);
    setMessage("");

    try {
      const matchesRef = collection(db, "matches");
      const existing = await getDocs(query(matchesRef));

      const already = existing.docs.some(d =>
        d.data().tournamentId === item.id &&
        d.data().fixtureGenerated === true
      );

      if (already) {
        setMessage("Fixtures pehle se generated hain. Duplicate fixtures nahi banaye gaye.");
        return;
      }

      const selected = item.teams
        .map(id => teams.find(t => t.id === id))
        .filter((t): t is Team => Boolean(t));

      if (selected.length !== item.teams.length) {
        setMessage("Kuch registered teams nahi milin. Teams dobara check karein.");
        return;
      }

      let fixtures: ReturnType<typeof createLeagueFixtures> = [];
      let groups: { name: string; teams: Team[] }[] = [];

      if (item.format === "Group") {
        const result = createGroupStage(
          selected,
          Math.max(1, item.groupCount || 2)
        );

        groups = result.groups;
        fixtures = result.fixtures;
      } else if (item.format === "Knockout") {
        fixtures = createKnockoutFixtures(
          selected,
          selected.length > 8
            ? "Round of 16"
            : selected.length > 4
              ? "Quarter-final"
              : selected.length > 2
                ? "Semi-final"
                : "Final"
        );
      } else {
        fixtures = createLeagueFixtures(selected);
      }

      if (!fixtures.length) {
        setMessage("Fixtures generate nahi ho sake. Teams check karein.");
        return;
      }

      const groupData = groups.map(g => ({
        name: g.name,
        teams: g.teams.map(t => t.id),
      }));

      for (const fixture of fixtures) {
        const teamA = fixture.teamA;
        const teamB = fixture.teamB;

        const matchData = {
          teamA: teamA.name,
          teamB: teamB.name,
          teamAId: teamA.id,
          teamBId: teamB.id,
          teamAPlayers: teamA.players || [],
          teamBPlayers: teamB.players || [],
          matchDate: item.startDate || "",
          overs: item.overs || 10,
          venue: item.venue || "",
          tournament: item.name,
          tournamentId: item.id,
          groupName: fixture.groupName || "",
          round: fixture.round,
          fixtureGenerated: true,
          fixtureNumber: fixture.fixtureNumber,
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

        const matchRef = doc(matchesRef);
        await setDoc(matchRef, matchData);

        // Publish the fixture immediately for the public tournament page.
        await setDoc(doc(db, "publicMatches", matchRef.id), {
          ...matchData,
          id: matchRef.id,
          updatedAt: serverTimestamp(),
        });
      }

      await updateDoc(doc(db, "tournaments", item.id), {
        fixturesGenerated: true,
        groups: groupData,
        fixturesCount: fixtures.length,
        updatedAt: serverTimestamp(),
      });

      setMessage(
        `${fixtures.length} fixtures successfully generated and published!`
      );
    } catch (error) {
      console.error(error);
      setMessage("Fixture generation error. Firebase Rules check karein.");
    } finally {
      setSaving(false);
    }
  }

  function toggleTeam(id: string) {
    setSelectedTeams(previous =>
      previous.includes(id)
        ? previous.filter(x => x !== id)
        : [...previous, id]
    );
  }

  if (loading) {
    return <main className="p-8 text-center">Loading tournaments...</main>;
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-green-800">
              Tournament Management
            </h1>
            <p className="text-sm text-gray-600">
              Royal Cricket Bedauli Admin
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => router.push("/admin/tournaments/playoffs")}
              className="rounded-lg bg-yellow-500 px-4 py-2 font-semibold text-green-950"
            >
              Tournament Playoffs
            </button>
            <button
              onClick={() => router.push("/admin/dashboard")}
              className="rounded-lg bg-green-700 px-4 py-2 text-white"
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-green-800">
            {message}
          </div>
        )}

        <form onSubmit={save} className="mb-8 rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-green-800">
            {editId ? "Edit Tournament" : "Create New Tournament"}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-gray-700">
              Tournament Name
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
                placeholder="Tournament name"
              />
            </label>

            <label className="text-sm font-semibold text-gray-700">
              Season
              <input
                value={season}
                onChange={e => setSeason(e.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
                placeholder="2026"
              />
            </label>

            <label className="text-sm font-semibold text-gray-700">
              Venue
              <input
                value={venue}
                onChange={e => setVenue(e.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
                placeholder="Ground name"
              />
            </label>

            <label className="text-sm font-semibold text-gray-700">
              Tournament Status
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="mt-1 w-full rounded-lg border bg-white p-3"
              >
                <option>Upcoming</option>
                <option>Ongoing</option>
                <option>Completed</option>
              </select>
            </label>

            <label className="text-sm font-semibold text-gray-700">
              Start Date
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
              />
            </label>

            <label className="text-sm font-semibold text-gray-700">
              End Date
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
              />
            </label>

            <label className="text-sm font-semibold text-gray-700">
              Tournament Format
              <select
                value={format}
                onChange={e => setFormat(e.target.value)}
                className="mt-1 w-full rounded-lg border bg-white p-3"
              >
                <option value="League">League</option>
                <option value="Group">Group Stage</option>
                <option value="Knockout">Knockout</option>
              </select>
            </label>

            <label className="text-sm font-semibold text-gray-700">
              Overs
              <select
                value={overs}
                onChange={e => setOvers(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border bg-white p-3"
              >
                <option value={5}>5 Overs</option>
                <option value={10}>10 Overs</option>
                <option value={15}>15 Overs</option>
                <option value={20}>20 Overs</option>
                <option value={50}>50 Overs</option>
              </select>
            </label>

            {format === "Group" && (
              <>
                <label className="text-sm font-semibold text-gray-700">
                  Number of Groups
                  <input
                    type="number"
                    min={2}
                    max={8}
                    value={groupCount}
                    onChange={e => setGroupCount(Math.max(2, Number(e.target.value)))}
                    className="mt-1 w-full rounded-lg border p-3"
                  />
                </label>

                <label className="text-sm font-semibold text-gray-700">
                  Qualifiers Per Group
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={qualifiers}
                    onChange={e => setQualifiers(Math.max(1, Number(e.target.value)))}
                    className="mt-1 w-full rounded-lg border p-3"
                  />
                </label>
              </>
            )}
          </div>

          <div className="mt-5">
            <h3 className="mb-3 font-bold text-gray-800">
              Register Teams ({selectedTeams.length} selected)
            </h3>

            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {teams.map(team => (
                <label
                  key={team.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border p-3"
                >
                  <input
                    type="checkbox"
                    checked={selectedTeams.includes(team.id)}
                    onChange={() => toggleTeam(team.id)}
                  />
                  <span className="text-sm font-medium">{team.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              disabled={saving}
              className="rounded-lg bg-green-700 px-6 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : editId ? "Update Tournament" : "Create Tournament"}
            </button>

            <button
              type="button"
              onClick={reset}
              className="rounded-lg border px-6 py-3"
            >
              Reset
            </button>
          </div>
        </form>

        <section className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-green-800">
            All Tournaments
          </h2>

          {items.length === 0 ? (
            <p className="text-gray-500">No tournaments created yet.</p>
          ) : (
            <div className="space-y-4">
              {items.map(item => (
                <div
                  key={item.id}
                  className="rounded-xl border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">
                        {item.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {item.season || ""} · {item.format || "League"} · {item.overs || 10} Overs
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        {item.venue || "Venue not set"}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        {item.teams?.length || 0} registered teams
                      </p>
                    </div>

                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      item.status === "Ongoing"
                        ? "bg-green-100 text-green-800"
                        : item.status === "Completed"
                          ? "bg-gray-200 text-gray-700"
                          : "bg-yellow-100 text-yellow-800"
                    }`}>
                      {item.status || "Upcoming"}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => edit(item)}
                      className="rounded-lg border px-4 py-2 text-sm"
                    >
                      Edit
                    </button>

                    <button
                      disabled={saving || item.fixturesGenerated}
                      onClick={() => generateFixtures(item)}
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm text-white disabled:opacity-50"
                    >
                      {item.fixturesGenerated ? "Fixtures Generated" : "Generate Fixtures"}
                    </button>

                    <button
                      onClick={() => remove(item.id)}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
