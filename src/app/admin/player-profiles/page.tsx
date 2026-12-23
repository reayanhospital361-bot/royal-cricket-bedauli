"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  getDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";

type Team = {
  id: string;
  name: string;
  players?: string[];
};

export default function PlayerProfilesAdmin() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamId, setTeamId] = useState("");
  const [player, setPlayer] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("");
  const [battingStyle, setBattingStyle] = useState("Right Hand");
  const [bowlingStyle, setBowlingStyle] = useState("Right Arm Medium");
  const [role, setRole] = useState("All Rounder");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    return onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Team, "id">),
      })));
    });
  }, []);

  const selectedTeam = teams.find((t) => t.id === teamId);
  const players = selectedTeam?.players || [];

  const profileId = teamId && player
    ? `${teamId}_${encodeURIComponent(player.trim())}`
    : "";

  async function loadProfile(team: string, name: string) {
    if (!team || !name) return;

    try {
      const id = `${team}_${encodeURIComponent(name.trim())}`;
      const snap = await getDoc(doc(db, "playerProfiles", id));

      if (snap.exists()) {
        const data = snap.data();
        setPhotoURL(data.photoURL || "");
        setJerseyNumber(data.jerseyNumber || "");
        setBattingStyle(data.battingStyle || "Right Hand");
        setBowlingStyle(data.bowlingStyle || "Right Arm Medium");
        setRole(data.role || "All Rounder");
        setMessage("Saved player profile loaded.");
      } else {
        setPhotoURL("");
        setJerseyNumber("");
        setBattingStyle("Right Hand");
        setBowlingStyle("Right Arm Medium");
        setRole("All Rounder");
        setMessage("New player profile.");
      }
    } catch {
      setMessage("Player profile load nahi hua.");
    }
  }

  async function saveProfile() {
    if (!teamId || !player || !profileId) {
      setMessage("Team aur player select kijiye.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      await setDoc(doc(db, "playerProfiles", profileId), {
        teamId,
        teamName: selectedTeam?.name || "",
        playerName: player,
        photoURL: photoURL.trim(),
        jerseyNumber: jerseyNumber.trim(),
        battingStyle,
        bowlingStyle,
        role,
        updatedAt: new Date().toISOString(),
      }, { merge: true });

      setMessage("Player profile successfully saved!");
    } catch (error) {
      console.error(error);
      setMessage("Save nahi hua. Firestore rules aur admin permission check kijiye.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-800">
      <header className="bg-[#009270] px-4 py-5 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest">ROYAL CRICKET BEDAULI</p>
            <h1 className="mt-1 text-2xl font-black">Player Management</h1>
            <p className="mt-1 text-sm text-green-100">Player Profiles & Details</p>
          </div>
          <span className="text-4xl">🏏</span>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-6">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold">Edit Player Profile</h2>
            <Link href="/admin" className="text-sm font-bold text-[#009270]">
              ← Admin
            </Link>
          </div>

          <label className="mb-2 block text-sm font-bold">Select Team</label>
          <select
            value={teamId}
            onChange={(e) => {
              setTeamId(e.target.value);
              setPlayer("");
              setMessage("");
            }}
            className="mb-5 w-full rounded-lg border border-gray-200 bg-white p-3"
          >
            <option value="">Choose Team</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>{team.name}</option>
            ))}
          </select>

          <label className="mb-2 block text-sm font-bold">Select Player</label>
          <select
            value={player}
            onChange={(e) => {
              setPlayer(e.target.value);
              loadProfile(teamId, e.target.value);
            }}
            disabled={!teamId}
            className="mb-5 w-full rounded-lg border border-gray-200 bg-white p-3 disabled:opacity-50"
          >
            <option value="">Choose Player</option>
            {players.map((name, index) => (
              <option key={`${name}-${index}`} value={name}>{name}</option>
            ))}
          </select>

          {player && (
            <>
              <div className="mb-5 flex items-center gap-4 rounded-xl bg-green-50 p-4">
                {photoURL ? (
                  <img
                    src={photoURL}
                    alt={player}
                    className="h-20 w-20 rounded-full border-2 border-green-200 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-3xl font-black text-[#009270]">
                    {player.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-extrabold">{player}</p>
                  <p className="text-sm text-gray-500">{selectedTeam?.name}</p>
                  <p className="mt-1 text-xs text-[#007a5e]">Player preview</p>
                </div>
              </div>

              <label className="mb-2 block text-sm font-bold">Player Photo URL</label>
              <input
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://example.com/player-photo.jpg"
                className="mb-5 w-full rounded-lg border border-gray-200 p-3"
              />

              <label className="mb-2 block text-sm font-bold">Jersey Number</label>
              <input
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(e.target.value)}
                placeholder="e.g. 07"
                className="mb-5 w-full rounded-lg border border-gray-200 p-3"
              />

              <label className="mb-2 block text-sm font-bold">Batting Style</label>
              <select
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value)}
                className="mb-5 w-full rounded-lg border border-gray-200 p-3"
              >
                <option>Right Hand</option>
                <option>Left Hand</option>
              </select>

              <label className="mb-2 block text-sm font-bold">Bowling Style</label>
              <select
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value)}
                className="mb-5 w-full rounded-lg border border-gray-200 p-3"
              >
                <option>Right Arm Fast</option>
                <option>Right Arm Medium</option>
                <option>Right Arm Off Spin</option>
                <option>Right Arm Leg Spin</option>
                <option>Left Arm Fast</option>
                <option>Left Arm Medium</option>
                <option>Left Arm Orthodox</option>
                <option>Left Arm Wrist Spin</option>
                <option>Does Not Bowl</option>
              </select>

              <label className="mb-2 block text-sm font-bold">Player Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mb-6 w-full rounded-lg border border-gray-200 p-3"
              >
                <option>Batter</option>
                <option>Bowler</option>
                <option>All Rounder</option>
                <option>Wicket Keeper</option>
              </select>

              <button
                onClick={saveProfile}
                disabled={saving}
                className="w-full rounded-xl bg-[#009270] px-5 py-3 font-extrabold text-white hover:bg-[#007a5e] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Player Profile"}
              </button>
            </>
          )}

          {message && (
            <p className="mt-4 rounded-lg bg-green-50 p-3 text-center text-sm font-semibold text-[#007a5e]">
              {message}
            </p>
          )}
        </div>
      </section>

      <footer className="bg-[#007a5e] px-4 py-5 text-center text-sm text-white">
        Royal Cricket Bedauli • Bedauli, Kapilvastu, Nepal
      </footer>
    </main>
  );
}
