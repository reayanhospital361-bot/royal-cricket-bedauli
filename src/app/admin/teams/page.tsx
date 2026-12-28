"use client";

import PlayerBulkScanner from "@/components/PlayerBulkScanner";
const cleanDoc = (obj: Record<string, unknown>) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot , updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type TeamDoc = {
  id: string;
  name: string;
  shortName?: string;
  logo?: string;
  captain?: string;
  city?: string;
  createdAt?: number;
};

type PlayerDoc = {
  id: string;
  name: string;
  teamName?: string;
  role?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  jerseyNo?: string;
  photo?: string;
  isCaptain?: boolean;
  createdAt?: number;
};

function compressSquare(file: File, size = 200): Promise<string> {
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

export default function TeamsPlayersAdminPage() {
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [players, setPlayers] = useState<PlayerDoc[]>([]);
  const [tab, setTab] = useState<"teams" | "players">("teams");
  const [saving, setSaving] = useState(false);

  // Team Form
  const [tName, setTName] = useState("");
  const [tShort, setTShort] = useState("");
  const [tCaptain, setTCaptain] = useState("");
  const [tCity, setTCity] = useState("Bedauli");
  const [tLogo, setTLogo] = useState("");
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);

  // Player Form
  const [pName, setPName] = useState("");
  const [pTeam, setPTeam] = useState("");
  const [pRole, setPRole] = useState("All-Rounder");
  const [pBat, setPBat] = useState("Right-Hand Bat");
  const [pBowl, setPBowl] = useState("Right-Arm Medium");
  const [pJersey, setPJersey] = useState("");
  const [pPhoto, setPPhoto] = useState("");
  const [pIsCaptain, setPIsCaptain] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);

  // Filters
  const [filterTeam, setFilterTeam] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TeamDoc).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    });
    const u2 = onSnapshot(collection(db, "players"), (snap) => {
      setPlayers(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PlayerDoc).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    });
    return () => { u1(); u2(); };
  }, []);

  const filteredPlayers = useMemo(() => {
    return players.filter((p) => {
      const matchTeam = filterTeam === "ALL" || p.teamName === filterTeam;
      const matchSearch = !search.trim() || p.name.toLowerCase().includes(search.trim().toLowerCase());
      return matchTeam && matchSearch;
    });
  }, [players, filterTeam, search]);

  function handleEditTeam(t: TeamDoc) {
    setEditingTeamId(t.id);
    setTName(t.name || "");
    setTShort(t.shortName || "");
    setTCaptain(t.captain || "");
    setTCity(t.city || "Bedauli");
    setTLogo(t.logo || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditTeam() {
    setEditingTeamId(null);
    setTName(""); setTShort(""); setTCaptain(""); setTCity("Bedauli"); setTLogo("");
  }

  async function handleAddTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!tName.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: tName.trim(),
        shortName: (tShort.trim() || tName.trim().slice(0, 3)).toUpperCase(),
        captain: tCaptain.trim(),
        city: tCity.trim(),
        logo: tLogo,
      };
      if (editingTeamId) {
        await updateDoc(doc(db, "teams", editingTeamId), payload);
        setEditingTeamId(null);
      } else {
        await addDoc(collection(db, "teams"), { ...payload, createdAt: Date.now() });
      }
      setTName(""); setTShort(""); setTCaptain(""); setTCity("Bedauli"); setTLogo("");
    } catch {
      alert("Team save nahi ho saki.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTeam(id: string) {
    if (!confirm("Team delete karni hai?")) return;
    await deleteDoc(doc(db, "teams", id));
  }

  function handleEditPlayer(p: PlayerDoc) {
    setEditingPlayerId(p.id);
    setPName(p.name || "");
    setPTeam(p.teamName || "");
    setPRole(p.role || "All-Rounder");
    setPBat(p.battingStyle || "Right-Hand Bat");
    setPBowl(p.bowlingStyle || "Right-Arm Medium");
    setPJersey(p.jerseyNo || "");
    setPPhoto(p.photo || "");
    setPIsCaptain(Boolean(p.isCaptain));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditPlayer() {
    setEditingPlayerId(null);
    setPName(""); setPTeam(""); setPRole("All-Rounder"); setPBat("Right-Hand Bat"); setPBowl("Right-Arm Medium"); setPJersey(""); setPPhoto(""); setPIsCaptain(false);
  }

  async function handleAddPlayer(e: React.FormEvent) {
  e.preventDefault();
  const nameVal = (typeof pName === "string" ? pName : "").trim();
  if (!nameVal) { alert("Player ka naam likhein."); return; }
  setSaving(true);
  try {
    const rawPhoto = typeof pPhoto === "string" ? pPhoto : "";
    const safePhoto = rawPhoto.length > 700000 ? "" : rawPhoto;
    if (rawPhoto && !safePhoto) {
      alert("Photo ka size bahut bada tha, isliye bina photo ke save kar rahe hain (baad mein chhoti photo lagayein).");
    }
    const payload = cleanDoc({
      name: nameVal,
      teamName: typeof pTeam === "string" ? pTeam : "",
      role: typeof pRole === "string" ? pRole : "Batsman",
      battingStyle: typeof pBat === "string" ? pBat : "",
      bowlingStyle: typeof pBowl === "string" ? pBowl : "",
      jerseyNo: typeof pJersey === "string" ? pJersey : "",
      photo: safePhoto,
        isCaptain: pIsCaptain,
      createdAt: Date.now(),
    });
    if (editingPlayerId) {
        await updateDoc(doc(db, "players", editingPlayerId), payload);
        setEditingPlayerId(null);
      } else {
        await addDoc(collection(db, "players"), payload);
      }
    if (typeof setPName === "function") setPName("");
    if (typeof setPPhoto === "function") setPPhoto("");
    if (pIsCaptain && pTeam) {
        const matchedTeam = teams.find((t) => t.name === pTeam);
        if (matchedTeam) {
          await updateDoc(doc(db, "teams", matchedTeam.id), { captain: nameVal });
        }
      }
      if (typeof setPJersey === "function") setPJersey("");
      setPIsCaptain(false);
    alert("Player save ho gaya!");
  } catch (err: unknown) {
    const eObj = err as { code?: string; message?: string };
    console.error("handleAddPlayer error:", err);
    alert("Player save nahi ho saka: " + (eObj?.code || "") + " " + (eObj?.message || String(err)));
  } finally {
    setSaving(false);
  }
}

  async function handleDeletePlayer(id: string) {
    if (!confirm("Player delete karna hai?")) return;
    await deleteDoc(doc(db, "players", id));
  }

  return (
    <main className="min-h-screen bg-slate-950 pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">ROYAL CRICKET BEDAULI</p>
            <h1 className="text-base font-black text-white">🛡️ Teams & Players Management</h1>
          </div>
          <span className="rounded-full bg-yellow-400 px-3 py-1 text-xs font-black text-slate-950">Admin</span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-3 pt-4">
        {/* KPI Cards */}
        <section className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-3.5">
            <p className="text-[11px] font-bold uppercase text-emerald-400">Total Teams</p>
            <p className="mt-1 text-2xl font-black text-white">{teams.length}</p>
          </div>
          <div className="rounded-2xl border border-yellow-500/30 bg-slate-900 p-3.5">
            <p className="text-[11px] font-bold uppercase text-yellow-400">Total Players</p>
            <p className="mt-1 text-2xl font-black text-yellow-300">{players.length}</p>
          </div>
        </section>

        {/* Switch Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
          <button
            type="button"
            onClick={() => setTab("teams")}
            className={`rounded-xl py-2.5 text-xs font-black ${tab === "teams" ? "bg-emerald-600 text-white" : "text-slate-400"}`}
          >
            🛡️ Teams ({teams.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("players")}
            className={`rounded-xl py-2.5 text-xs font-black ${tab === "players" ? "bg-emerald-600 text-white" : "text-slate-400"}`}
          >
            🏏 Players ({players.length})
          </button>
        </div>

        {/* TEAMS TAB */}
        {tab === "teams" && (
          <section className="space-y-4">
            <form onSubmit={handleAddTeam} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="text-sm font-black text-emerald-400">+ Add New Team</h2>
              <div className="flex items-center gap-3">
                <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-emerald-500/60 bg-slate-950 text-xs font-bold text-emerald-300">
                  {tLogo ? <img src={tLogo} alt="Logo" className="h-full w-full object-cover" /> : "📷 Logo"}
                  <input type="file" accept="image/*" onChange={async (e) => e.target.files?.[0] && setTLogo(await compressSquare(e.target.files[0], 180))} className="hidden" />
                </label>
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <input type="text" value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Team Name *" required className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                  <input type="text" value={tShort} onChange={(e) => setTShort(e.target.value)} placeholder="Short Name (RCB)" maxLength={4} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase text-white" />
                  <input type="text" value={tCaptain} onChange={(e) => setTCaptain(e.target.value)} placeholder="Captain Name" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                  <input type="text" value={tCity} onChange={(e) => setTCity(e.target.value)} placeholder="Village / City" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                </div>
              </div>
              <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-500 disabled:opacity-50">
                {saving ? "Saving..." : editingTeamId ? "Update Team" : "Save Team"}
              </button>
              {editingTeamId && (
                <button type="button" onClick={cancelEditTeam} className="w-full rounded-xl border border-slate-700 bg-slate-800 py-2 text-xs font-bold text-slate-300">
                  Cancel Edit
                </button>
              )}
            </form>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {teams.map((t) => {
                const count = players.filter((p) => p.teamName === t.name).length;
                return (
                  <div key={t.id} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-500/40 bg-slate-950 text-xs font-black text-emerald-300">
                        {t.logo ? <img src={t.logo} alt={t.name} className="h-full w-full object-cover" /> : t.shortName || "TM"}
                      </div>
                      <div>
                        <p className="text-sm font-black text-white">{t.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {t.captain ? `C: ${t.captain} · ` : ""}{count} Players
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => handleEditTeam(t)} className="rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-xs font-bold text-amber-300">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDeleteTeam(t.id)} className="rounded-lg bg-red-950/70 px-2.5 py-1.5 text-xs font-bold text-red-400">
                      Delete
                    </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* PLAYERS TAB */}
        {tab === "players" && (
          <section className="space-y-4">
            <form onSubmit={handleAddPlayer} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="text-sm font-black text-yellow-300">+ Add New Player (Auto POTM Photo Sync)</h2>
              <div className="flex items-center gap-3">
                <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-yellow-400/60 bg-slate-950 text-xs font-bold text-yellow-300">
                  {pPhoto ? <img src={pPhoto} alt="Player" className="h-full w-full object-cover" /> : "📷 Photo"}
                  <input type="file" accept="image/*" onChange={async (e) => e.target.files?.[0] && setPPhoto(await compressSquare(e.target.files[0], 180))} className="hidden" />
                </label>
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <input type="text" value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Player Full Name *" required className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                  <select value={pTeam} onChange={(e) => setPTeam(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                    <option value="">Select Team</option>
                    {teams.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                  <select value={pRole} onChange={(e) => setPRole(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                    <option>Batsman</option>
                    <option>Bowler</option>
                    <option>All-Rounder</option>
                    <option>Wicket-Keeper</option>
                  </select>
                  <input type="text" value={pJersey} onChange={(e) => setPJersey(e.target.value)} placeholder="Jersey No. (e.g. 7)" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                  <select value={pBat} onChange={(e) => setPBat(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200">
                    <option>Right-Hand Bat</option>
                    <option>Left-Hand Bat</option>
                  </select>
                  <select value={pBowl} onChange={(e) => setPBowl(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200">
                    <option>Right-Arm Medium</option>
                    <option>Right-Arm Fast</option>
                    <option>Right-Arm Spin</option>
                    <option>Left-Arm Pace</option>
                    <option>Left-Arm Spin</option>
                    <option>None</option>
              </select>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-amber-300 sm:col-span-2">
                <input type="checkbox" checked={pIsCaptain} onChange={(e) => setPIsCaptain(e.target.checked)} className="h-4 w-4 accent-amber-400" />
                <span>Team Captain (C) banayein</span>
              </label>
                </div>
              </div>
              <button type="submit" disabled={saving} className="w-full rounded-xl bg-yellow-400 py-2.5 text-xs font-black text-slate-950 hover:bg-yellow-300 disabled:opacity-50">
                {saving ? "Saving..." : editingPlayerId ? "Update Player" : "Save Player"}
              </button>
            {editingPlayerId && (
              <button type="button" onClick={cancelEditPlayer} className="w-full rounded-xl border border-slate-700 bg-slate-800 py-2 text-xs font-bold text-slate-300">
                Cancel Edit
              </button>
            )}
            </form>
          <PlayerBulkScanner defaultTeamName={typeof pTeam === "string" ? pTeam : "Royal cricket bedauli"} />

            {/* Search & Team Filter */}
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search player..." className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white" />
              <select value={filterTeam} onChange={(e) => setFilterTeam(e.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white">
                <option value="ALL">All Teams</option>
                {teams.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
              </select>
            </div>

            {/* Players List */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {filteredPlayers.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-yellow-400/50 bg-slate-950 text-sm font-black text-yellow-300">
                      {p.photo ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover" /> : p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-black text-white">
                        {p.name} {p.jerseyNo ? <span className="text-xs text-yellow-300">#{p.jerseyNo}</span> : null}
                      </p>
                      <p className="text-[11px] text-emerald-400">{p.teamName || "Unassigned"} · {p.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => handleEditPlayer(p)} className="rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-xs font-bold text-amber-300">
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDeletePlayer(p.id)} className="rounded-lg bg-red-950/70 px-2.5 py-1.5 text-xs font-bold text-red-400">
                    Delete
                  </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
