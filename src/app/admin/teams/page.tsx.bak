"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp, setDoc
} from "firebase/firestore";
import { useRouter } from "next/navigation";

type Team = {
  id: string;
  name: string;
  players: string[];
};


async function compressPlayerPhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Photo 10 MB se chhoti honi chahiye.");
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Photo open nahi hui."));
    });

    async function makeBlob(maxSize: number, quality: number): Promise<Blob> {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Photo compression failed.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => blob ? resolve(blob) : reject(new Error("Photo compression failed.")),
          "image/jpeg",
          quality
        );
      });
    }

    let blob = await makeBlob(640, 0.65);
    if (blob.size > 450 * 1024) blob = await makeBlob(480, 0.5);
    if (blob.size > 700 * 1024) {
      throw new Error("Photo bahut badi hai. Chhoti photo select karein.");
    }

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Photo read nahi hui."));
      reader.readAsDataURL(blob);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function TeamsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [playersText, setPlayersText] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [message, setMessage] = useState("");

  const [editing, setEditing] = useState<{
    teamId: string; index: number; name: string;
  } | null>(null);
  const [role, setRole] = useState("Player");
  const [jersey, setJersey] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [removingPhoto, setRemovingPhoto] = useState(false);

  useEffect(() => {
    let unsubscribeTeams: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.push("/admin");
        return;
      }

      const q = query(collection(db, "teams"), orderBy("createdAt", "desc"));
      unsubscribeTeams = onSnapshot(q, (snapshot) => {
        setTeams(snapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<Team, "id">),
        })));
        setLoading(false);
      }, (error) => {
        console.error(error);
        setMessage("Teams load nahi hue. Firestore Rules check karein.");
        setLoading(false);
      });
    });

    return () => {
      unsubscribeAuth();
      unsubscribeTeams?.();
    };
  }, [router]);

  async function saveTeam(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const players = playersText.split("\n")
      .map((name) => name.trim()).filter(Boolean);

    if (!teamName.trim()) {
      setMessage("Team ka naam likhein.");
      return;
    }
    if (players.length !== 11) {
      setMessage("Exactly 11 players ke naam likhein.");
      return;
    }
    if (new Set(players.map((name) => name.toLowerCase())).size !== 11) {
      setMessage("Duplicate player name allowed nahi hai.");
      return;
    }

    try {
      setSaving(true);
      await addDoc(collection(db, "teams"), {
        name: teamName.trim(),
        players,
        createdAt: serverTimestamp(),
      });
      setTeamName("");
      setPlayersText("");
      setMessage("Team successfully saved!");
    } catch (error) {
      console.error(error);
      setMessage("Team save nahi hui. Firestore Rules check karein.");
    } finally {
      setSaving(false);
    }
  }

  async function openPlayerEditor(team: Team, index: number) {
    const name = team.players[index];
    setEditing({ teamId: team.id, index, name });
    setPhotoFile(null);
    setRemovingPhoto(false);
    setRole("Player");
    setJersey("");
    setPhoto("");

    try {
      const profileId = `${team.id}-${index}`;
      const snap = await import("firebase/firestore").then(({ getDoc }) =>
        getDoc(doc(db, "playerProfiles", profileId))
      );
      if (snap.exists()) {
        const data = snap.data();
        setRole(data.role || "Player");
        setJersey(data.jerseyNumber || "");
        setPhoto(data.photo || "");
      }
    } catch (error) {
      console.error(error);
      setMessage("Player details load nahi hue.");
    }
  }

  async function savePlayerProfile() {
    if (!editing) return;

    try {
      setSaving(true);
      setMessage("");

      const profileId = `${editing.teamId}-${editing.index}`;
      let photoUrl = removingPhoto ? "" : photo;

      if (photoFile) {
        photoUrl = await compressPlayerPhoto(photoFile);
      }

      await setDoc(doc(db, "playerProfiles", profileId), {
        teamId: editing.teamId,
        playerIndex: editing.index,
        name: editing.name,
        role: role.trim() || "Player",
        jerseyNumber: jersey.trim(),
        photo: photoUrl,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      setPhoto(photoUrl);
      setPhotoFile(null);
      setRemovingPhoto(false);
      setMessage("Player profile successfully updated!");
      setEditing(null);
    } catch (error: any) {
      console.error("PLAYER PROFILE SAVE ERROR:", error);
      setMessage(
        `Save Error: ${error?.code || "unknown"} - ${error?.message || "Unknown error"}`
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeTeam(id: string) {
    if (!confirm("Kya aap is team ko delete karna chahte hain?")) return;
    try {
      await deleteDoc(doc(db, "teams", id));
      setMessage("Team deleted successfully.");
    } catch (error) {
      console.error(error);
      setMessage("Delete nahi hua. Firestore Rules check karein.");
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-green-950 p-6 text-white">Loading Teams...</main>;
  }

  return (
    <main className="min-h-screen bg-green-950 p-5 text-white">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-yellow-500 pb-5">
        <div>
          <h1 className="text-2xl font-black text-yellow-400">ROYAL CRICKET BEDAULI</h1>
          <p className="text-gray-300">Teams & Players Management</p>
        </div>
        <button onClick={() => router.push("/admin/dashboard")}
          className="rounded-lg bg-yellow-400 px-4 py-2 font-bold text-green-950">
          Dashboard
        </button>
      </header>

      <section className="mb-7 rounded-2xl border border-yellow-500/40 bg-green-900 p-5">
        <h2 className="mb-4 text-xl font-bold text-yellow-300">Add New Team</h2>
        <form onSubmit={saveTeam} className="space-y-4">
          <div>
            <label className="mb-2 block font-semibold">Team Name</label>
            <input value={teamName} onChange={(e) => setTeamName(e.target.value)}
              placeholder="Enter team name"
              className="w-full rounded-lg bg-white p-3 text-black" />
          </div>
          <div>
            <label className="mb-2 block font-semibold">Players (Exactly 11, one name per line)</label>
            <textarea value={playersText} onChange={(e) => setPlayersText(e.target.value)}
              rows={11} placeholder={"Player 1\nPlayer 2\nPlayer 3\n..."}
              className="w-full rounded-lg bg-white p-3 text-black" />
          </div>
          <button type="submit" disabled={saving}
            className="w-full rounded-lg bg-yellow-400 p-3 font-bold text-green-950 disabled:opacity-50">
            {saving ? "Saving..." : "Save Team"}
          </button>
        </form>
      </section>

      {message && (
        <p className="mb-5 rounded-lg bg-green-800 p-3 text-yellow-200">{message}</p>
      )}

      {editing && (
        <section className="mb-7 rounded-2xl border border-yellow-400 bg-green-900 p-5">
          <h2 className="mb-1 text-xl font-black text-yellow-300">Edit Player Profile</h2>
          <p className="mb-4 text-sm text-green-100">{editing.name}</p>

          {photo && !removingPhoto && (
            <img src={photo} alt="Player" className="mb-3 h-28 w-28 rounded-xl border-2 border-yellow-300 object-cover" />
          )}

          <label className="mb-2 block font-semibold">Player Photo</label>
          <input type="file" accept="image/*"
            onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
            className="mb-3 block w-full rounded-lg bg-white p-2 text-black" />

          {photoFile && <p className="mb-2 text-sm text-yellow-200">{photoFile.name}</p>}

          {photo && !removingPhoto && (
            <button type="button" onClick={() => setRemovingPhoto(true)}
              className="mb-4 rounded-lg bg-red-600 px-3 py-2 text-sm font-bold">
              Remove Current Photo
            </button>
          )}
          {removingPhoto && (
            <p className="mb-3 text-sm text-yellow-200">Photo will be removed from profile.</p>
          )}

          <label className="mb-2 block font-semibold">Playing Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}
            className="mb-4 w-full rounded-lg bg-white p-3 text-black">
            {["Player", "Batsman", "Bowler", "All-Rounder", "Wicket-Keeper", "Captain", "Wicket-Keeper Batsman"].map((item) =>
              <option key={item} value={item}>{item}</option>
            )}
          </select>

          <label className="mb-2 block font-semibold">Jersey Number</label>
          <input value={jersey} onChange={(e) => setJersey(e.target.value)}
            placeholder="Enter jersey number"
            className="mb-4 w-full rounded-lg bg-white p-3 text-black" />

          <div className="flex flex-wrap gap-3">
            <button onClick={savePlayerProfile} disabled={saving}
              className="rounded-lg bg-yellow-400 px-5 py-3 font-black text-green-950 disabled:opacity-50">
              {saving ? "Saving..." : "Save Player Profile"}
            </button>
            <button onClick={() => setEditing(null)}
              className="rounded-lg bg-gray-200 px-5 py-3 font-bold text-gray-900">
              Cancel
            </button>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-xl font-bold text-yellow-300">Saved Teams ({teams.length})</h2>
        {teams.length === 0 ? (
          <p className="rounded-xl bg-green-900 p-4 text-gray-300">Abhi koi team save nahi hai.</p>
        ) : (
          <div className="space-y-4">
            {teams.map((team) => (
              <div key={team.id} className="rounded-xl border border-green-700 bg-green-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="text-lg font-bold text-yellow-300">{team.name}</h3>
                  <button onClick={() => removeTeam(team.id)}
                    className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold">Delete Team</button>
                </div>
                <p className="mt-2 text-sm text-gray-300">{team.players?.length || 0} Players</p>
                <ol className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {team.players?.map((player, index) => (
                    <li key={index} className="flex items-center justify-between gap-2 rounded-lg bg-green-800 p-3">
                      <span>{index + 1}. {player}</span>
                      <button onClick={() => openPlayerEditor(team, index)}
                        className="shrink-0 rounded-lg bg-yellow-400 px-3 py-2 text-xs font-black text-green-950">
                        Edit Profile
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
