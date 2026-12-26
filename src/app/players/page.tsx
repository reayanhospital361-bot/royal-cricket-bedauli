"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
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
  bio?: string;
  photo?: string;
  matches?: number;
  runs?: number;
  wickets?: number;
  highScore?: string;
  bestBowling?: string;
};

export default function PublicPlayersPage() {
  const [players, setPlayers] = useState<PlayerDoc[]>([]);
  const [search, setSearch] = useState("");
  const [team, setTeam] = useState("ALL");
  const [selected, setSelected] = useState<PlayerDoc | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "players"), (snap) => {
      setPlayers(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PlayerDoc));
    });
    return () => unsub();
  }, []);

  const teamNames = useMemo(
    () => Array.from(new Set(players.map((p) => p.teamName || "Unassigned"))).sort(),
    [players]
  );

  const filtered = useMemo(() => {
    return players.filter((p) => {
      const okTeam = team === "ALL" || (p.teamName || "Unassigned") === team;
      const q = search.trim().toLowerCase();
      const okQ = !q || p.name.toLowerCase().includes(q);
      return okTeam && okQ;
    });
  }, [players, team, search]);

  return (
    <main className="min-h-screen bg-[#0b1117] pb-16 text-white">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-yellow-200">ROYAL CRICKET BEDAULI</p>
          <h1 className="text-base font-black text-white">🏏 Player Profiles</h1>
        </div>
        <Link href="/live-score" className="rounded-full bg-white px-3.5 py-1.5 text-xs font-black text-[#009270]">
          Live Score
        </Link>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        <div className="grid grid-cols-2 gap-2">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search player..." className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white" />
          <select value={team} onChange={(e) => setTeam(e.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white">
            <option value="ALL">All Teams</option>
            {teamNames.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-3 text-left transition hover:border-emerald-500/50"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-yellow-400/50 bg-slate-950 text-sm font-black text-yellow-300">
                {p.photo ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover" /> : p.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-white">
                  {p.name} {p.jerseyNo ? <span className="text-xs text-yellow-300">#{p.jerseyNo}</span> : null}
                </p>
                <p className="text-[11px] font-bold text-emerald-400">{p.teamName || "Royal Cricket Bedauli"}</p>
                <p className="text-[10px] text-slate-400">{p.role || "Player"} · {p.runs || 0} Runs · {p.wickets || 0} Wkts</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Player Profile Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-emerald-500/40 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#005a45] to-[#0b2a5b] px-4 py-3">
              <span className="text-xs font-black uppercase tracking-wider text-yellow-300">Player Profile</span>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg bg-black/30 px-2.5 py-1 text-xs font-black text-white">
                Close ✕
              </button>
            </div>

            <div className="space-y-4 p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-yellow-400 bg-slate-950 text-xl font-black text-yellow-300">
                  {selected.photo ? <img src={selected.photo} alt={selected.name} className="h-full w-full object-cover" /> : selected.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-black text-white">
                    {selected.name} {selected.jerseyNo ? <span className="text-sm text-yellow-300">#{selected.jerseyNo}</span> : null}
                  </h2>
                  <p className="text-xs font-bold text-emerald-400">{selected.teamName || "Royal Cricket Bedauli"}</p>
                  <p className="text-[11px] text-slate-400">{selected.role} {selected.city ? `· 📍 ${selected.city}` : ""}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-3 text-xs">
                <div><span className="text-[10px] text-slate-400">Batting Style</span><p className="font-bold text-white">{selected.battingStyle || "Right-Hand Bat"}</p></div>
                <div><span className="text-[10px] text-slate-400">Bowling Style</span><p className="font-bold text-white">{selected.bowlingStyle || "None"}</p></div>
              </div>

              <div className="grid grid-cols-5 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-center">
                <div><span className="text-[9px] text-slate-400">M</span><p className="text-sm font-black text-white">{selected.matches || 0}</p></div>
                <div><span className="text-[9px] text-slate-400">Runs</span><p className="text-sm font-black text-yellow-300">{selected.runs || 0}</p></div>
                <div><span className="text-[9px] text-slate-400">Wkts</span><p className="text-sm font-black text-emerald-400">{selected.wickets || 0}</p></div>
                <div><span className="text-[9px] text-slate-400">HS</span><p className="text-sm font-black text-white">{selected.highScore || "0"}</p></div>
                <div><span className="text-[9px] text-slate-400">Best</span><p className="text-sm font-black text-white">{selected.bestBowling || "0/0"}</p></div>
              </div>

              {selected.bio && (
                <p className="rounded-xl bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-300">{selected.bio}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
