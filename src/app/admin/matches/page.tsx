"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type MatchDoc = {
  id: string;
  tournamentId?: string;
  tournamentName?: string;
  teamA: string;
  teamB: string;
  round?: string;
  date?: string;
  time?: string;
  venue?: string;
  overs?: number;
  status?: string;
  result?: string;
  liveScore?: { runs?: number; wickets?: number; overs?: string; battingTeam?: string };
  createdAt?: number;
};

type SimpleOption = { id: string; name: string; overs?: number };

export default function MatchManagementAdminPage() {
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [tournaments, setTournaments] = useState<SimpleOption[]>([]);
  const [teams, setTeams] = useState<SimpleOption[]>([]);
  const [filter, setFilter] = useState<"ALL" | "Live" | "Upcoming" | "Completed">("ALL");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // New Match Form
  const [tournamentId, setTournamentId] = useState("");
  const [teamA, setTeamA] = useState("");
  const [teamB, setTeamB] = useState("");
  const [round, setRound] = useState("League Match");
  const [overs, setOvers] = useState(12);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("14:00");
  const [venue, setVenue] = useState("Bedauli Cricket Ground");

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "publicMatches"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MatchDoc);
      setMatches(list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    });
    const u2 = onSnapshot(collection(db, "tournaments"), (snap) => {
      setTournaments(snap.docs.map((d) => ({ id: d.id, name: String(d.data().name || ""), overs: d.data().overs })));
    });
    const u3 = onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map((d) => ({ id: d.id, name: String(d.data().name || "") })));
    });
    return () => { u1(); u2(); u3(); };
  }, []);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      const st = m.status || "Upcoming";
      const matchStatus = filter === "ALL" || st === filter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (m.teamA || "").toLowerCase().includes(q) ||
        (m.teamB || "").toLowerCase().includes(q) ||
        (m.tournamentName || "").toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [matches, filter, search]);

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!teamA.trim() || !teamB.trim() || teamA.trim() === teamB.trim()) {
      alert("2 alag-alag teams ka naam likhein ya select karein.");
      return;
    }
    setSaving(true);
    try {
      const selectedT = tournaments.find((t) => t.id === tournamentId);
      await addDoc(collection(db, "publicMatches"), {
        tournamentId: selectedT?.id || "",
        tournamentName: selectedT?.name || "Friendly Match",
        teamA: teamA.trim(),
        teamB: teamB.trim(),
        round,
        overs: Number(overs) || 12,
        totalOvers: Number(overs) || 12,
        date,
        time,
        venue: venue.trim(),
        status: "Upcoming",
        scoreHistory: [],
        createdAt: Date.now(),
      });
      setTeamA("");
      setTeamB("");
      setShowForm(false);
    } catch {
      alert("Match create nahi ho saka.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    await updateDoc(doc(db, "publicMatches", id), { status });
  }

  async function setResult(m: MatchDoc) {
    const text = prompt("Match Result likhein:", m.result || `${m.teamA} won by ...`);
    if (text === null) return;
    await updateDoc(doc(db, "publicMatches", m.id), {
      result: text.trim(),
      status: "Completed",
    });
  }

  async function removeMatch(id: string) {
    if (!confirm("Is match ko delete karna hai?")) return;
    await deleteDoc(doc(db, "publicMatches", id));
  }

  return (
    <main className="min-h-screen bg-slate-950 pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">ROYAL CRICKET BEDAULI</p>
            <h1 className="text-base font-black text-white">🏏 Match Management</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-yellow-300"
          >
            {showForm ? "Close ✕" : "+ Schedule Match"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-3 pt-4">
        {/* KPIs */}
        <section className="grid grid-cols-4 gap-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-2.5 text-center">
            <p className="text-[10px] font-bold uppercase text-slate-400">Total</p>
            <p className="mt-0.5 text-xl font-black text-white">{matches.length}</p>
          </div>
          <div className="rounded-2xl border border-red-500/30 bg-slate-900 p-2.5 text-center">
            <p className="text-[10px] font-bold uppercase text-red-400">Live</p>
            <p className="mt-0.5 text-xl font-black text-red-400">{matches.filter((m) => m.status === "Live").length}</p>
          </div>
          <div className="rounded-2xl border border-blue-500/30 bg-slate-900 p-2.5 text-center">
            <p className="text-[10px] font-bold uppercase text-blue-400">Upcoming</p>
            <p className="mt-0.5 text-xl font-black text-blue-300">{matches.filter((m) => (m.status || "Upcoming") === "Upcoming").length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-2.5 text-center">
            <p className="text-[10px] font-bold uppercase text-emerald-400">Done</p>
            <p className="mt-0.5 text-xl font-black text-emerald-300">{matches.filter((m) => m.status === "Completed").length}</p>
          </div>
        </section>

        {/* Schedule Match Form */}
        {showForm && (
          <form onSubmit={handleCreateMatch} className="space-y-3 rounded-2xl border border-yellow-400/40 bg-slate-900 p-4 shadow-xl">
            <h2 className="text-sm font-black text-yellow-300">➕ Schedule New Match</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={tournamentId}
                onChange={(e) => {
                  setTournamentId(e.target.value);
                  const t = tournaments.find((x) => x.id === e.target.value);
                  if (t?.overs) setOvers(t.overs);
                }}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">Friendly / Open Match</option>
                {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>

              <select value={round} onChange={(e) => setRound(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                <option>League Match</option>
                <option>Quarter Final</option>
                <option>Semi Final</option>
                <option>Final</option>
                <option>Friendly</option>
              </select>

              <input list="team-list" value={teamA} onChange={(e) => setTeamA(e.target.value)} placeholder="Team A Name *" required className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              <input list="team-list" value={teamB} onChange={(e) => setTeamB(e.target.value)} placeholder="Team B Name *" required className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              <datalist id="team-list">
                {teams.map((t) => <option key={t.id} value={t.name} />)}
              </datalist>

              <div className="grid grid-cols-3 gap-2">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white" />
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white" />
                <input type="number" min={1} max={50} value={overs} onChange={(e) => setOvers(Number(e.target.value) || 12)} placeholder="Overs" className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-center text-xs font-bold text-yellow-300" />
              </div>

              <input type="text" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue / Ground" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            </div>

            <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-500 disabled:opacity-50">
              {saving ? "Saving..." : "Save Match"}
            </button>
          </form>
        )}

        {/* Filter Tabs + Search */}
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
            {(["ALL", "Live", "Upcoming", "Completed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-xl py-2 text-xs font-black ${filter === tab ? "bg-emerald-600 text-white" : "text-slate-400"}`}
              >
                {tab}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search by team or tournament..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
        </div>

        {/* Matches List */}
        <section className="space-y-2.5">
          {filteredMatches.length === 0 ? (
            <p className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-xs text-slate-400">
              Koi match nahi mila.
            </p>
          ) : (
            filteredMatches.map((m) => (
              <div key={m.id} className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900 p-3.5 shadow">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase text-yellow-300">
                      {m.tournamentName || "Open Match"} · {m.round || "Match"} · {m.overs || 12} Ov
                    </p>
                    <h3 className="mt-0.5 text-base font-black text-white">
                      {m.teamA} <span className="text-slate-500">vs</span> {m.teamB}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      📅 {m.date || "TBA"} {m.time ? `· ${m.time}` : ""} {m.venue ? `· 📍 ${m.venue}` : ""}
                    </p>
                  </div>
                  <select
                    value={m.status || "Upcoming"}
                    onChange={(e) => updateStatus(m.id, e.target.value)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-black ${
                      m.status === "Live"
                        ? "border-red-500/50 bg-red-950 text-red-300"
                        : m.status === "Completed"
                        ? "border-emerald-500/50 bg-emerald-950 text-emerald-300"
                        : "border-blue-500/50 bg-blue-950 text-blue-300"
                    }`}
                  >
                    <option value="Live">🔴 Live</option>
                    <option value="Upcoming">🕒 Upcoming</option>
                    <option value="Completed">✅ Completed</option>
                  </select>
                </div>

                {m.liveScore && typeof m.liveScore.runs === "number" && (
                  <p className="rounded-lg bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-emerald-300">
                    Score: {m.liveScore.battingTeam || m.teamA} {m.liveScore.runs}/{m.liveScore.wickets ?? 0} ({m.liveScore.overs || "0.0"} ov)
                  </p>
                )}

                {m.result && (
                  <p className="text-xs font-bold text-yellow-300">🏆 {m.result}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-2.5">
                  <Link href="/admin/live-scoring" className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-500">
                    ⚡ Score Live
                  </Link>
                  <button type="button" onClick={() => setResult(m)} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-yellow-300 hover:bg-slate-700">
                    🏆 Set Result
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const nextDate = window.prompt("Match Date (YYYY-MM-DD)", m.date || "");
                      if (nextDate === null) return;
                      const nextTime = window.prompt("Match Time (24h HH:MM, jaise 16:00 = 4:00 PM)", m.time || "");
                      if (nextTime === null) return;
                      try {
                        await updateDoc(doc(db, "publicMatches", m.id), {
                          date: nextDate.trim(),
                          time: nextTime.trim(),
                        });
                        window.alert("Date & Time updated!");
                      } catch (err) {
                        window.alert("Update fail: " + (err instanceof Error ? err.message : String(err)));
                      }
                    }}
                    className="rounded-lg bg-blue-900/70 px-3 py-1.5 text-xs font-bold text-blue-200 hover:bg-blue-800"
                  >
                    🕒 Edit Time
                  </button>
                  <button type="button" onClick={() => removeMatch(m.id)} className="ml-auto rounded-lg bg-red-950/70 px-2.5 py-1.5 text-xs font-bold text-red-400 hover:bg-red-900">
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
