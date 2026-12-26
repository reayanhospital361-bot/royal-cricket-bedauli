"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type TeamItem = {
  id: string;
  name: string;
  shortName: string;
  group: string;
  captain?: string;
};

type TournamentDoc = {
  id: string;
  name: string;
  season?: string;
  format?: string;
  overs?: number;
  venue?: string;
  prizePool?: string;
  status?: "Upcoming" | "Live" | "Completed" | string;
  teams?: TeamItem[];
  createdAt?: number;
};

type MatchDoc = {
  id: string;
  tournamentId?: string;
  tournamentName?: string;
  teamA: string;
  teamB: string;
  groupName?: string;
  round?: string;
  date?: string;
  time?: string;
  overs?: number;
  status?: string;
  result?: string;
};

export default function TournamentManagementAdminPage() {
  const [tournaments, setTournaments] = useState<TournamentDoc[]>([]);
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [activeTab, setActiveTab] = useState<"teams" | "fixtures" | "points" | "settings">("teams");
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create Tournament form
  const [tName, setTName] = useState("");
  const [tSeason, setTSeason] = useState("2026");
  const [tFormat, setTFormat] = useState("League + Knockout");
  const [tOvers, setTOvers] = useState(12);
  const [tVenue, setTVenue] = useState("Bedauli Cricket Ground, Kapilvastu");
  const [tPrize, setTPrize] = useState("");

  // Add Team form
  const [teamName, setTeamName] = useState("");
  const [teamShort, setTeamShort] = useState("");
  const [teamGroup, setTeamGroup] = useState("Group A");
  const [teamCaptain, setTeamCaptain] = useState("");

  // Add Match form
  const [mTeamA, setMTeamA] = useState("");
  const [mTeamB, setMTeamB] = useState("");
  const [mRound, setMRound] = useState("League Match");
  const [mGroup, setMGroup] = useState("Group A");
  const [mDate, setMDate] = useState("");
  const [mTime, setMTime] = useState("14:00");

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "tournaments"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as TournamentDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setTournaments(list);
      if (!selectedId && list.length > 0) {
        const live = list.find((t) => t.status === "Live") || list[0];
        setSelectedId(live.id);
      }
    });
    const u2 = onSnapshot(collection(db, "publicMatches"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MatchDoc);
      setMatches(list);
    });
    return () => {
      u1();
      u2();
    };
  }, [selectedId]);

  const currentTournament = useMemo(
    () => tournaments.find((t) => t.id === selectedId) || null,
    [tournaments, selectedId]
  );

  const tournamentTeams = currentTournament?.teams || [];

  const tournamentMatches = useMemo(() => {
    if (!currentTournament) return [];
    return matches.filter(
      (m) =>
        m.tournamentId === currentTournament.id ||
        (m.tournamentName && m.tournamentName === currentTournament.name)
    );
  }, [matches, currentTournament]);

  // Auto Points Table calculation
  const pointsByGroup = useMemo(() => {
    const groups: Record<
      string,
      { name: string; p: number; w: number; l: number; t: number; pts: number }[]
    > = {};

    tournamentTeams.forEach((team) => {
      const g = team.group || "Group A";
      if (!groups[g]) groups[g] = [];
      groups[g].push({ name: team.name, p: 0, w: 0, l: 0, t: 0, pts: 0 });
    });

    tournamentMatches
      .filter((m) => m.status === "Completed")
      .forEach((m) => {
        const res = (m.result || "").toLowerCase();
        Object.values(groups).forEach((rows) => {
          const rowA = rows.find((r) => r.name === m.teamA);
          const rowB = rows.find((r) => r.name === m.teamB);
          if (!rowA && !rowB) return;
          if (rowA) rowA.p += 1;
          if (rowB) rowB.p += 1;

          if (res.includes("tie") || res.includes("draw")) {
            if (rowA) { rowA.t += 1; rowA.pts += 1; }
            if (rowB) { rowB.t += 1; rowB.pts += 1; }
          } else if (m.teamA && res.includes(m.teamA.toLowerCase()) && res.includes("won")) {
            if (rowA) { rowA.w += 1; rowA.pts += 2; }
            if (rowB) rowB.l += 1;
          } else if (m.teamB && res.includes(m.teamB.toLowerCase()) && res.includes("won")) {
            if (rowB) { rowB.w += 1; rowB.pts += 2; }
            if (rowA) rowA.l += 1;
          }
        });
      });

    Object.keys(groups).forEach((g) => {
      groups[g].sort((a, b) => b.pts - a.pts || b.w - a.w);
    });
    return groups;
  }, [tournamentTeams, tournamentMatches]);

  async function handleCreateTournament(e: React.FormEvent) {
    e.preventDefault();
    if (!tName.trim()) return;
    setSaving(true);
    try {
      const ref = await addDoc(collection(db, "tournaments"), {
        name: tName.trim(),
        season: tSeason.trim() || "2026",
        format: tFormat,
        overs: Number(tOvers) || 12,
        venue: tVenue.trim(),
        prizePool: tPrize.trim(),
        status: "Live",
        teams: [],
        createdAt: Date.now(),
      });
      setSelectedId(ref.id);
      setTName("");
      setTPrize("");
      setShowCreate(false);
    } catch (err) {
      console.error(err);
      alert("Tournament create nahi ho saka.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!currentTournament || !teamName.trim()) return;
    setSaving(true);
    try {
      const short =
        teamShort.trim().toUpperCase() ||
        teamName.trim().slice(0, 3).toUpperCase();
      const newTeam: TeamItem = {
        id: String(Date.now()),
        name: teamName.trim(),
        shortName: short,
        group: teamGroup,
        captain: teamCaptain.trim(),
      };
      await updateDoc(doc(db, "tournaments", currentTournament.id), {
        teams: [...tournamentTeams, newTeam],
      });
      setTeamName("");
      setTeamShort("");
      setTeamCaptain("");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTeam(teamId: string) {
    if (!currentTournament || !confirm("Team delete karni hai?")) return;
    const updated = tournamentTeams.filter((t) => t.id !== teamId);
    await updateDoc(doc(db, "tournaments", currentTournament.id), {
      teams: updated,
    });
  }

  async function handleAddMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!currentTournament || !mTeamA || !mTeamB || mTeamA === mTeamB) {
      alert("2 alag-alag teams select karein.");
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, "publicMatches"), {
        tournamentId: currentTournament.id,
        tournamentName: currentTournament.name,
        teamA: mTeamA,
        teamB: mTeamB,
        groupName: mGroup,
        round: mRound,
        date: mDate || new Date().toISOString().slice(0, 10),
        time: mTime,
        overs: currentTournament.overs || 12,
        totalOvers: currentTournament.overs || 12,
        status: "Upcoming",
        scoreHistory: [],
      });
      setMTeamA("");
      setMTeamB("");
    } finally {
      setSaving(false);
    }
  }

  async function handleAutoGenerateFixtures() {
    if (!currentTournament || tournamentTeams.length < 2) {
      alert("Kam se kam 2 teams add karein.");
      return;
    }
    if (!confirm("Har group ki sabhi teams ke beech auto matches generate karne hain?")) return;
    setSaving(true);
    try {
      const grouped: Record<string, TeamItem[]> = {};
      tournamentTeams.forEach((t) => {
        const g = t.group || "Group A";
        if (!grouped[g]) grouped[g] = [];
        grouped[g].push(t);
      });

      let count = 0;
      for (const [gName, list] of Object.entries(grouped)) {
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const exists = tournamentMatches.some(
              (m) =>
                (m.teamA === list[i].name && m.teamB === list[j].name) ||
                (m.teamA === list[j].name && m.teamB === list[i].name)
            );
            if (!exists) {
              await addDoc(collection(db, "publicMatches"), {
                tournamentId: currentTournament.id,
                tournamentName: currentTournament.name,
                teamA: list[i].name,
                teamB: list[j].name,
                groupName: gName,
                round: "League Match",
                date: new Date().toISOString().slice(0, 10),
                time: "14:00",
                overs: currentTournament.overs || 12,
                totalOvers: currentTournament.overs || 12,
                status: "Upcoming",
                scoreHistory: [],
              });
              count += 1;
            }
          }
        }
      }
      alert(count > 0 ? `${count} naye matches generate ho gaye!` : "Sabhi matches pehle se bane hue hain.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMatch(matchId: string) {
    if (!confirm("Match delete karna hai?")) return;
    await deleteDoc(doc(db, "publicMatches", matchId));
  }

  async function updateTournamentStatus(status: string) {
    if (!currentTournament) return;
    await updateDoc(doc(db, "tournaments", currentTournament.id), { status });
  }

  async function handleDeleteTournament() {
    if (!currentTournament) return;
    if (!confirm(`"${currentTournament.name}" ko permanently delete karna hai?`)) return;
    await deleteDoc(doc(db, "tournaments", currentTournament.id));
    setSelectedId("");
  }

  return (
    <main className="min-h-screen bg-slate-950 pb-14 text-white">
      {/* Royal Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">
              ROYAL CRICKET BEDAULI ADMIN
            </p>
            <h1 className="text-base font-black text-white">
              🏆 Advanced Tournament Management
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(!showCreate)}
            className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-yellow-300"
          >
            {showCreate ? "Close ✕" : "+ New Tournament"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-3 pt-4">
        {/* Top KPI Stats */}
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-400">Tournaments</p>
            <p className="mt-1 text-2xl font-black text-white">{tournaments.length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-3">
            <p className="text-[11px] font-bold uppercase text-emerald-400">Live Active</p>
            <p className="mt-1 text-2xl font-black text-emerald-300">
              {tournaments.filter((t) => t.status === "Live").length}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-500/30 bg-slate-900 p-3">
            <p className="text-[11px] font-bold uppercase text-blue-400">Teams (Selected)</p>
            <p className="mt-1 text-2xl font-black text-blue-200">{tournamentTeams.length}</p>
          </div>
          <div className="rounded-2xl border border-yellow-500/30 bg-slate-900 p-3">
            <p className="text-[11px] font-bold uppercase text-yellow-400">Matches</p>
            <p className="mt-1 text-2xl font-black text-yellow-300">{tournamentMatches.length}</p>
          </div>
        </section>

        {/* Create Tournament Form */}
        {showCreate && (
          <form
            onSubmit={handleCreateTournament}
            className="space-y-3 rounded-2xl border border-yellow-400/40 bg-slate-900 p-4 shadow-xl"
          >
            <h2 className="text-sm font-black text-yellow-300">✨ Create New Tournament</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="Tournament Name (e.g. Royal Cup Bedauli 2026)"
                required
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-semibold text-white"
              />
              <input
                type="text"
                value={tVenue}
                onChange={(e) => setTVenue(e.target.value)}
                placeholder="Venue / Ground Name"
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <select
                value={tFormat}
                onChange={(e) => setTFormat(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option>League + Knockout</option>
                <option>Knockout Only</option>
                <option>Round Robin League</option>
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={tOvers}
                  onChange={(e) => setTOvers(Number(e.target.value) || 12)}
                  placeholder="Overs"
                  className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm font-bold text-yellow-300"
                />
                <input
                  type="text"
                  value={tSeason}
                  onChange={(e) => setTSeason(e.target.value)}
                  placeholder="Season"
                  className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={tPrize}
                  onChange={(e) => setTPrize(e.target.value)}
                  placeholder="Prize Pool"
                  className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-black text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Tournament"}
            </button>
          </form>
        )}

        {/* Tournament Selector */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-3">
          <label className="mb-1.5 block text-[11px] font-bold uppercase text-slate-400">
            Select Active Tournament
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white"
          >
            {tournaments.length === 0 && <option value="">Koi tournament nahi hai — upar se banayein</option>}
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.status || "Live"} · {t.overs || 12} Overs)
              </option>
            ))}
          </select>
        </section>

        {currentTournament && (
          <>
            {/* Navigation Tabs */}
            <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
              {[
                { id: "teams", label: "🛡️ Teams" },
                { id: "fixtures", label: "🗓️ Fixtures" },
                { id: "points", label: "🏆 Points" },
                { id: "settings", label: "⚙️ Settings" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`rounded-xl py-2 text-xs font-black transition ${
                    activeTab === tab.id
                      ? "bg-emerald-600 text-white shadow"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB 1: TEAMS */}
            {activeTab === "teams" && (
              <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="text-sm font-black text-emerald-400">🛡️ Manage Teams & Groups</h2>
                <form onSubmit={handleAddTeam} className="grid gap-2 sm:grid-cols-5">
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Team Name *"
                    required
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={teamShort}
                    onChange={(e) => setTeamShort(e.target.value)}
                    placeholder="Short (RCB)"
                    maxLength={4}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase text-white"
                  />
                  <select
                    value={teamGroup}
                    onChange={(e) => setTeamGroup(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option>Group A</option>
                    <option>Group B</option>
                    <option>Group C</option>
                    <option>Group D</option>
                  </select>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-emerald-600 py-2 text-xs font-black text-white hover:bg-emerald-500"
                  >
                    + Add Team
                  </button>
                </form>

                <div className="grid gap-2 sm:grid-cols-2">
                  {tournamentTeams.length === 0 ? (
                    <p className="text-xs text-slate-400">Abhi koi team add nahi hui hai.</p>
                  ) : (
                    tournamentTeams.map((team) => (
                      <div
                        key={team.id}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600/20 text-xs font-black text-emerald-300 border border-emerald-500/40">
                            {team.shortName}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-white">{team.name}</p>
                            <p className="text-[11px] text-slate-400">{team.group}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteTeam(team.id)}
                          className="text-xs font-bold text-red-400 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* TAB 2: FIXTURES */}
            {activeTab === "fixtures" && (
              <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-emerald-400">🗓️ Match Schedule & Fixtures</h2>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleAutoGenerateFixtures}
                    className="rounded-xl bg-yellow-400 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
                  >
                    ⚡ Auto-Generate Group Fixtures
                  </button>
                </div>

                <form onSubmit={handleAddMatch} className="grid gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 sm:grid-cols-6">
                  <select
                    value={mTeamA}
                    onChange={(e) => setMTeamA(e.target.value)}
                    required
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs font-bold text-white sm:col-span-2"
                  >
                    <option value="">Select Team A</option>
                    {tournamentTeams.map((t) => (
                      <option key={t.id} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                  <select
                    value={mTeamB}
                    onChange={(e) => setMTeamB(e.target.value)}
                    required
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs font-bold text-white sm:col-span-2"
                  >
                    <option value="">Select Team B</option>
                    {tournamentTeams.map((t) => (
                      <option key={t.id} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                  <select
                    value={mRound}
                    onChange={(e) => setMRound(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs text-white"
                  >
                    <option>League Match</option>
                    <option>Quarter Final</option>
                    <option>Semi Final</option>
                    <option>Final</option>
                  </select>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-emerald-600 py-2 text-xs font-black text-white hover:bg-emerald-500"
                  >
                    + Add Match
                  </button>
                </form>

                <div className="space-y-2">
                  {tournamentMatches.length === 0 ? (
                    <p className="text-xs text-slate-400">Abhi koi match schedule nahi hai.</p>
                  ) : (
                    tournamentMatches.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3"
                      >
                        <div>
                          <p className="text-[10px] font-bold uppercase text-yellow-300">
                            {m.round || "Match"} · {m.groupName || "Open"} · {m.status || "Upcoming"}
                          </p>
                          <p className="text-sm font-black text-white">
                            {m.teamA} <span className="text-slate-400">vs</span> {m.teamB}
                          </p>
                          {m.result && <p className="text-xs font-semibold text-emerald-400">{m.result}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href="/admin/live-scoring"
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                          >
                            ⚡ Score Live
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteMatch(m.id)}
                            className="rounded-lg bg-red-950/70 px-2.5 py-1.5 text-xs font-bold text-red-400 hover:bg-red-900"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* TAB 3: AUTO POINTS TABLE */}
            {activeTab === "points" && (
              <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="text-sm font-black text-yellow-300">🏆 Auto-Calculated Points Table</h2>
                {Object.keys(pointsByGroup).length === 0 ? (
                  <p className="text-xs text-slate-400">Pehle Teams tab mein teams add karein.</p>
                ) : (
                  Object.entries(pointsByGroup).map(([groupName, rows]) => (
                    <div key={groupName} className="overflow-hidden rounded-xl border border-slate-800">
                      <div className="bg-slate-800/80 px-3 py-2 text-xs font-black uppercase text-emerald-300">
                        {groupName}
                      </div>
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-950 text-slate-400">
                          <tr>
                            <th className="px-3 py-2">Team</th>
                            <th className="px-2 py-2 text-center">P</th>
                            <th className="px-2 py-2 text-center">W</th>
                            <th className="px-2 py-2 text-center">L</th>
                            <th className="px-2 py-2 text-center">T</th>
                            <th className="px-3 py-2 text-right">Pts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 bg-slate-950/60">
                          {rows.map((r, i) => (
                            <tr key={r.name} className={i < 2 ? "bg-emerald-950/30" : ""}>
                              <td className="px-3 py-2.5 font-bold text-white">
                                {i + 1}. {r.name}
                              </td>
                              <td className="px-2 py-2.5 text-center text-slate-300">{r.p}</td>
                              <td className="px-2 py-2.5 text-center text-emerald-400 font-bold">{r.w}</td>
                              <td className="px-2 py-2.5 text-center text-red-400">{r.l}</td>
                              <td className="px-2 py-2.5 text-center text-slate-300">{r.t}</td>
                              <td className="px-3 py-2.5 text-right font-black text-yellow-300">{r.pts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))
                )}
              </section>
            )}

            {/* TAB 4: SETTINGS */}
            {activeTab === "settings" && (
              <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="text-sm font-black text-emerald-400">⚙️ Tournament Settings</h2>
                <div className="flex flex-wrap gap-2">
                  {["Upcoming", "Live", "Completed"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateTournamentStatus(st)}
                      className={`rounded-xl px-4 py-2 text-xs font-black ${
                        currentTournament.status === st
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      Set {st}
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    onClick={handleDeleteTournament}
                    className="rounded-xl bg-red-600 px-4 py-2 text-xs font-black text-white hover:bg-red-500"
                  >
                    🗑️ Delete Tournament
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
