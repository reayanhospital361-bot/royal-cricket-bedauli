"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicNav } from "@/components/PublicShell";
import Link from "next/link";

type Player = {
  id: string;
  name: string;
  team: string;
  role: string;
  image: string;
  jersey: string;
};

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    return onSnapshot(collection(db, "teams"), (snapshot) => {
      const result: Player[] = [];

      snapshot.docs.forEach((doc) => {
        const team = doc.data();
        const teamName = team.name || team.teamName || "Royal Cricket Team";

        if (Array.isArray(team.players)) {
          team.players.forEach((player: any, index: number) => {
            const name =
              typeof player === "string"
                ? player
                : player?.name || player?.playerName || "";

            if (!name) return;

            result.push({
              id: `${doc.id}-${index}`,
              name,
              team: teamName,
              role: typeof player === "object" ? player.role || "Player" : "Player",
              image: typeof player === "object" ? player.photo || player.image || "" : "",
              jersey: typeof player === "object" ? String(player.jerseyNumber || player.jersey || "") : "",
            });
          });
        }
      });

      setPlayers(result);
      setLoading(false);
    }, (error) => {
      console.error("Players loading error:", error);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    return players.filter((player) =>
      `${player.name} ${player.team} ${player.role}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [players, search]);

  return (
    <main className="min-h-screen bg-[#edf1ef] text-[#183b32]">
      <PublicNav />

      <div className="mx-auto max-w-6xl px-3 py-6 md:px-6 md:py-9">
        <section className="mb-6 rounded-2xl bg-[#007a5e] p-6 text-white shadow-md md:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-yellow-300">
            Royal Cricket Bedauli
          </p>
          <h1 className="mt-2 text-3xl font-black md:text-4xl">
            Players Directory
          </h1>
          <p className="mt-2 text-sm text-green-50">
            Teams ke sabhi registered cricket players ek jagah.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-3">
              <div className="text-2xl font-black text-yellow-300">{players.length}</div>
              <div className="text-xs">Total Players</div>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3">
              <div className="text-2xl font-black text-yellow-300">
                {new Set(players.map((p) => p.team)).size}
              </div>
              <div className="text-xs">Registered Teams</div>
            </div>
          </div>
        </section>

        <div className="mb-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player or team..."
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#009270] focus:ring-2 focus:ring-green-100"
          />
        </div>

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center">
            Loading players...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <div className="mb-3 text-5xl">🏏</div>
            <h2 className="font-bold">No players found</h2>
            <p className="mt-2 text-sm text-gray-500">
              Players ko Admin Teams section mein save karein.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((player) => (
              <Link
                href={`/players/${encodeURIComponent(player.id)}`}
                key={player.id}
                className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                {player.image ? (
                  <img
                    src={player.image}
                    alt={player.name}
                    className="h-16 w-16 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-green-50 text-3xl">
                    🏏
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-extrabold">{player.name}</h2>
                  <p className="mt-1 truncate text-xs font-semibold text-[#007a5e]">
                    {player.team}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-full bg-green-50 px-2 py-1 text-[10px] font-bold text-green-800">
                      {player.role}
                    </span>
                    {player.jersey && (
                      <span className="rounded-full bg-yellow-50 px-2 py-1 text-[10px] font-bold text-yellow-800">
                        #{player.jersey}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
