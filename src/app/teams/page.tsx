"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type RawPlayer = string | { name?: string; role?: string; photo?: string; jerseyNo?: string };

type TeamDoc = {
  id: string;
  name: string;
  shortName?: string;
  city?: string;
  captain?: string;
  logo?: string;
  players?: RawPlayer[];
  createdAt?: number;
};

type PlayerDoc = {
  id: string;
  name: string;
  teamName?: string;
  teamId?: string;
  role?: string;
  photo?: string;
  jerseyNo?: string;
};

type SquadMember = {
  name: string;
  role?: string;
  photo?: string;
  jerseyNo?: string;
};

export default function PublicTeamsPage() {
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [allPlayers, setAllPlayers] = useState<PlayerDoc[]>([]);
  const [search, setSearch] = useState("");
  const [openTeamId, setOpenTeamId] = useState<string | null>(null);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "teams"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as TeamDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setTeams(list);
      if (list.length > 0) setOpenTeamId((prev) => prev || list[0].id);
    });
    const u2 = onSnapshot(collection(db, "players"), (snap) => {
      setAllPlayers(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PlayerDoc));
    });
    return () => { u1(); u2(); };
  }, []);

  function getSquad(team: TeamDoc): SquadMember[] {
    const fromTeam: SquadMember[] = Array.isArray(team.players)
      ? team.players
          .map((p) =>
            typeof p === "string"
              ? { name: p.trim() }
              : { name: String(p?.name || "").trim(), role: p?.role, photo: p?.photo, jerseyNo: p?.jerseyNo }
          )
          .filter((p) => p.name)
      : [];

    const fromCol: SquadMember[] = allPlayers
      .filter(
        (p) =>
          (p.teamId && p.teamId === team.id) ||
          (p.teamName && p.teamName.trim().toLowerCase() === (team.name || "").trim().toLowerCase())
      )
      .map((p) => ({ name: p.name, role: p.role, photo: p.photo, jerseyNo: p.jerseyNo }));

    const merged = new Map<string, SquadMember>();
    fromTeam.forEach((m) => merged.set(m.name.toLowerCase(), m));
    fromCol.forEach((m) => merged.set(m.name.toLowerCase(), { ...merged.get(m.name.toLowerCase()), ...m }));
    return Array.from(merged.values());
  }

  const enrichedTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams
      .map((t) => ({ team: t, squad: getSquad(t) }))
      .filter(({ team, squad }) => {
        if (!q) return true;
        return (
          (team.name || "").toLowerCase().includes(q) ||
          (team.city || "").toLowerCase().includes(q) ||
          squad.some((p) => p.name.toLowerCase().includes(q))
        );
      });
  }, [teams, allPlayers, search]);

  const totalPlayersCount = useMemo(
    () => enrichedTeams.reduce((acc, item) => acc + item.squad.length, 0),
    [enrichedTeams]
  );

  return (
    <main className="min-h-screen bg-[#f2f5f7] pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#fef08a" }}>
            ROYAL CRICKET BEDAULI
          </p>
          <h1 className="text-base font-black" style={{ color: "#ffffff" }}>
            🛡️ Teams & Squads
          </h1>
        </div>
        <Link
          href="/players"
          className="rounded-full bg-white px-3.5 py-1.5 text-xs font-black shadow-sm"
          style={{ color: "#007a5e" }}
        >
          All Players
        </Link>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        {/* Compact Summary Strip */}
        <section className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#64748b" }}>Teams</p>
            <p className="mt-0.5 text-xl font-black" style={{ color: "#007a5e" }}>{teams.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#64748b" }}>Players</p>
            <p className="mt-0.5 text-xl font-black" style={{ color: "#0b2a5b" }}>{totalPlayersCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#64748b" }}>Location</p>
            <p className="mt-1 truncate text-xs font-black" style={{ color: "#0f172a" }}>Bedauli, NP</p>
          </div>
        </section>

        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search team or player name..."
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold shadow-sm outline-none focus:border-[#009270]"
            style={{ color: "#0f172a" }}
          />
        </div>

        {/* Teams List */}
        {enrichedTeams.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-bold" style={{ color: "#64748b" }}>
            Koi registered team nahi mili.
          </div>
        ) : (
          <section className="space-y-3">
            {enrichedTeams.map(({ team, squad }) => {
              const isOpen = openTeamId === team.id || search.trim().length > 0;
              return (
                <article
                  key={team.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {/* Team Card Header */}
                  <button
                    type="button"
                    onClick={() => setOpenTeamId(isOpen ? null : team.id)}
                    className="flex w-full items-center gap-3.5 p-4 text-left transition hover:bg-slate-50"
                  >
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#009270] bg-gradient-to-br from-[#007a5e] to-[#0b2a5b] text-base font-black shadow-sm"
                      style={{ color: "#fef08a" }}
                    >
                      {team.logo ? (
                        <img src={team.logo} alt={team.name} className="h-full w-full object-cover" />
                      ) : (
                        (team.shortName || team.name || "RC").slice(0, 2).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-black" style={{ color: "#0f172a" }}>
                        {team.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-black"
                          style={{ backgroundColor: "#ecfdf5", color: "#007a5e" }}
                        >
                          👥 {squad.length} Players
                        </span>
                        {team.captain && (
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                            style={{ backgroundColor: "#fef9c3", color: "#854d0e" }}
                          >
                            👑 {team.captain}
                          </span>
                        )}
                        {team.city && (
                          <span className="text-[11px] font-semibold" style={{ color: "#64748b" }}>
                            📍 {team.city}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-black"
                      style={{ color: "#0b2a5b" }}
                    >
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </button>

                  {/* 2-Column Squad Grid */}
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-[#f8fafc] p-3.5">
                      <div className="mb-2.5 flex items-center justify-between">
                        <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: "#007a5e" }}>
                          Playing Squad ({squad.length})
                        </p>
                        <Link href="/players" className="text-[11px] font-bold" style={{ color: "#0b2a5b" }}>
                          Profiles →
                        </Link>
                      </div>

                      {squad.length === 0 ? (
                        <p className="rounded-xl bg-white p-4 text-center text-xs font-semibold" style={{ color: "#64748b" }}>
                          Is team mein abhi players add nahi hue hain.
                        </p>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {squad.map((p, idx) => (
                            <div
                              key={`${team.id}-${p.name}-${idx}`}
                              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs"
                            >
                              <div
                                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#009270]/40 bg-emerald-50 text-xs font-black"
                                style={{ color: "#007a5e" }}
                              >
                                {p.photo ? (
                                  <img src={p.photo} alt={p.name} className="h-full w-full object-cover" />
                                ) : (
                                  idx + 1
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-black" style={{ color: "#0f172a" }}>
                                  {p.name}
                                </p>
                                <p className="truncate text-[10px] font-semibold" style={{ color: "#64748b" }}>
                                  {p.role || (p.jerseyNo ? `Jersey #${p.jerseyNo}` : "Squad Player")}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
