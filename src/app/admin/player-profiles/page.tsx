"use client";

import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type PlayerDoc = {
  id: string;
  name: string;
  teamName?: string;
  role?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  jerseyNo?: string;
  city?: string;
  phone?: string;
  bio?: string;
  photo?: string;
  matches?: number;
  runs?: number;
  wickets?: number;
  highScore?: string;
  bestBowling?: string;
  createdAt?: number;
};

type TeamOption = { id: string; name: string };

function compressPhoto(file: File, size = 220): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const m = Math.min(img.width, img.height);
        c.getContext("2d")?.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
        resolve(c.toDataURL("image/jpeg", 0.75));
      };
      img.src = String(ev.target?.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminPlayersPage() {
  const [players, setPlayers] = useState<PlayerDoc[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filterTeam, setFilterTeam] = useState("ALL");

  // Profile Form States
  const [name, setName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [role, setRole] = useState("All-Rounder");
  const [battingStyle, setBattingStyle] = useState("Right-Hand Bat");
  const [bowlingStyle, setBowlingStyle] = useState("Right-Arm Medium");
  const [jerseyNo, setJerseyNo] = useState("");
  const [city, setCity] = useState("Bedauli");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [photo, setPhoto] = useState("");
  const [matches, setMatches] = useState(0);
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [highScore, setHighScore] = useState("0");
  const [bestBowling, setBestBowling] = useState("0/0");

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "players"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as PlayerDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setPlayers(list);
    });
    const u2 = onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map((d) => ({ id: d.id, name: String(d.data().name || "") })));
    });
    return () => { u1(); u2(); };
  }, []);

  const filtered = useMemo(() => {
    return players.filter((p) => {
      const okTeam = filterTeam === "ALL" || p.teamName === filterTeam;
      const q = search.trim().toLowerCase();
      const okQ = !q || p.name.toLowerCase().includes(q) || (p.teamName || "").toLowerCase().includes(q);
      return okTeam && okQ;
    });
  }, [players, filterTeam, search]);

  function resetForm() {
    setEditId(null); setName(""); setTeamName(""); setRole("All-Rounder");
    setBattingStyle("Right-Hand Bat"); setBowlingStyle("Right-Arm Medium");
    setJerseyNo(""); setCity("Bedauli"); setPhone(""); setBio(""); setPhoto("");
    setMatches(0); setRuns(0); setWickets(0); setHighScore("0"); setBestBowling("0/0");
  }

  function startEdit(p: PlayerDoc) {
    setEditId(p.id);
    setName(p.name || "");
    setTeamName(p.teamName || "");
    setRole(p.role || "All-Rounder");
    setBattingStyle(p.battingStyle || "Right-Hand Bat");
    setBowlingStyle(p.bowlingStyle || "Right-Arm Medium");
    setJerseyNo(p.jerseyNo || "");
    setCity(p.city || "Bedauli");
    setPhone(p.phone || "");
    setBio(p.bio || "");
    setPhoto(p.photo || "");
    setMatches(Number(p.matches || 0));
    setRuns(Number(p.runs || 0));
    setWickets(Number(p.wickets || 0));
    setHighScore(p.highScore || "0");
    setBestBowling(p.bestBowling || "0/0");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const payload = {
      name: name.trim(),
      teamName: teamName || "Unassigned",
      role, battingStyle, bowlingStyle,
      jerseyNo: jerseyNo.trim(),
      city: city.trim(),
      phone: phone.trim(),
      bio: bio.trim(),
      photo,
      matches: Number(matches) || 0,
      runs: Number(runs) || 0,
      wickets: Number(wickets) || 0,
      highScore: highScore.trim() || "0",
      bestBowling: bestBowling.trim() || "0/0",
    };
    try {
      if (editId) {
        await updateDoc(doc(db, "players", editId), payload);
      } else {
        await addDoc(collection(db, "players"), { ...payload, createdAt: Date.now() });
      }
      resetForm();
      setShowForm(false);
    } catch {
      alert("Player profile save nahi ho saka.");
    } finally {
      setSaving(false);
    }
  }

  async function removePlayer(id: string) {
    if (!confirm("Is player profile ko delete karna hai?")) return;
    await deleteDoc(doc(db, "players", id));
  }

  return (
    <main className="min-h-screen bg-slate-950 pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">ROYAL CRICKET BEDAULI</p>
            <h1 className="text-base font-black text-white">👤 Player Profiles & Details</h1>
          </div>
          <button
            type="button"
            onClick={() => { if (showForm) resetForm(); setShowForm(!showForm); }}
            className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-yellow-300"
          >
            {showForm ? "Close ✕" : "+ Add Player"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-3 pt-4">
        {/* KPIs */}
        <section className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-slate-400">Players</p>
            <p className="text-xl font-black text-white">{players.length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-emerald-400">With Photo</p>
            <p className="text-xl font-black text-emerald-300">{players.filter((p) => p.photo).length}</p>
          </div>
          <div className="rounded-2xl border border-yellow-500/30 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-yellow-400">Teams</p>
            <p className="text-xl font-black text-yellow-300">{teams.length}</p>
          </div>
        </section>

        {/* Add / Edit Player Form */}
        {showForm && (
          <form onSubmit={handleSave} className="space-y-3 rounded-2xl border border-yellow-400/40 bg-slate-900 p-4 shadow-xl">
            <h2 className="text-sm font-black text-yellow-300">
              {editId ? "✏️ Edit Player Profile" : "➕ New Player Profile"}
            </h2>

            <div className="flex items-center gap-3">
              <label className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-yellow-400/60 bg-slate-950 text-xs font-bold text-yellow-300">
                {photo ? <img src={photo} alt="Player" className="h-full w-full object-cover" /> : "📷 Photo"}
                <input type="file" accept="image/*" onChange={async (e) => e.target.files?.[0] && setPhoto(await compressPhoto(e.target.files[0]))} className="hidden" />
              </label>
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Player Full Name *" required className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white" />
                <select value={teamName} onChange={(e) => setTeamName(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                  <option value="">Select Team</option>
                  {teams.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                  <option>Batsman</option>
                  <option>Bowler</option>
                  <option>All-Rounder</option>
                  <option>Wicket-Keeper</option>
                </select>
                <input type="text" value={jerseyNo} onChange={(e) => setJerseyNo(e.target.value)} placeholder="Jersey No. (e.g. 18)" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <select value={battingStyle} onChange={(e) => setBattingStyle(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200">
                <option>Right-Hand Bat</option>
                <option>Left-Hand Bat</option>
              </select>
              <select value={bowlingStyle} onChange={(e) => setBowlingStyle(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200">
                <option>Right-Arm Medium</option>
                <option>Right-Arm Fast</option>
                <option>Right-Arm Spin</option>
                <option>Left-Arm Pace</option>
                <option>Left-Arm Spin</option>
                <option>None</option>
              </select>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Village / City" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (Admin only)" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
            </div>

            {/* Career Stats */}
            <div className="grid grid-cols-5 gap-1.5 rounded-xl bg-slate-950 p-2.5">
              <div>
                <label className="block text-[9px] text-slate-400">Matches</label>
                <input type="number" min={0} value={matches} onChange={(e) => setMatches(Number(e.target.value))} className="w-full rounded bg-slate-900 px-1.5 py-1 text-xs font-bold text-white" />
              </div>
              <div>
                <label className="block text-[9px] text-slate-400">Runs</label>
                <input type="number" min={0} value={runs} onChange={(e) => setRuns(Number(e.target.value))} className="w-full rounded bg-slate-900 px-1.5 py-1 text-xs font-bold text-yellow-300" />
              </div>
              <div>
                <label className="block text-[9px] text-slate-400">Wkts</label>
                <input type="number" min={0} value={wickets} onChange={(e) => setWickets(Number(e.target.value))} className="w-full rounded bg-slate-900 px-1.5 py-1 text-xs font-bold text-emerald-300" />
              </div>
              <div>
                <label className="block text-[9px] text-slate-400">HS</label>
                <input type="text" value={highScore} onChange={(e) => setHighScore(e.target.value)} placeholder="54*" className="w-full rounded bg-slate-900 px-1.5 py-1 text-xs font-bold text-white" />
              </div>
              <div>
                <label className="block text-[9px] text-slate-400">Best Bowl</label>
                <input type="text" value={bestBowling} onChange={(e) => setBestBowling(e.target.value)} placeholder="3/12" className="w-full rounded bg-slate-900 px-1.5 py-1 text-xs font-bold text-white" />
              </div>
            </div>

            <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Short Player Bio (optional)" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />

            <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-500 disabled:opacity-50">
              {saving ? "Saving..." : editId ? "Update Player Profile" : "Save Player Profile"}
            </button>
          </form>
        )}

        {/* Search & Team Filter */}
        <div className="grid grid-cols-2 gap-2">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search player..." className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white" />
          <select value={filterTeam} onChange={(e) => setFilterTeam(e.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white">
            <option value="ALL">All Teams</option>
            {teams.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
          </select>
        </div>

        {/* Players List */}
        <section className="grid gap-2.5 sm:grid-cols-2">
          {filtered.map((p) => (
            <div key={p.id} className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900 p-3.5 shadow">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-yellow-400/50 bg-slate-950 text-sm font-black text-yellow-300">
                  {p.photo ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover" /> : p.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-white">
                    {p.name} {p.jerseyNo ? <span className="text-xs text-yellow-300">#{p.jerseyNo}</span> : null}
                  </p>
                  <p className="text-[11px] font-bold text-emerald-400">{p.teamName || "Unassigned"} · {p.role}</p>
                  <p className="text-[10px] text-slate-400">{p.battingStyle} · {p.bowlingStyle}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-950 py-1.5 text-center text-[10px]">
                <div><span className="text-slate-400">M</span><p className="font-black text-white">{p.matches || 0}</p></div>
                <div><span className="text-slate-400">Runs</span><p className="font-black text-yellow-300">{p.runs || 0}</p></div>
                <div><span className="text-slate-400">Wkts</span><p className="font-black text-emerald-400">{p.wickets || 0}</p></div>
                <div><span className="text-slate-400">HS</span><p className="font-black text-white">{p.highScore || "0"}</p></div>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-800 pt-2">
                <button type="button" onClick={() => startEdit(p)} className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-bold text-yellow-300 hover:bg-slate-700">
                  ✏️ Edit Profile
                </button>
                <button type="button" onClick={() => removePlayer(p.id)} className="ml-auto rounded-lg bg-red-950/70 px-2.5 py-1 text-xs font-bold text-red-400">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
