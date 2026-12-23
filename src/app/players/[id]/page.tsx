"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { doc, getDoc, collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicNav } from "@/components/PublicShell";

function PlayerProfileContent() {
  const params = useParams();
  const id = decodeURIComponent(String(params.id || ""));
  const [player, setPlayer] = useState<any>(null);
  const [teamName, setTeamName] = useState("");
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState<any[]>([]);

  useEffect(() => {
    async function loadPlayer() {
      try {
        const separator = id.lastIndexOf("-");
        if (separator < 1) return;

        const teamId = id.slice(0, separator);
        const index = Number(id.slice(separator + 1));

        if (!Number.isInteger(index) || index < 0) return;

        const snap = await getDoc(doc(db, "teams", teamId));
        if (!snap.exists()) return;

        const team = snap.data();
        const players = Array.isArray(team.players) ? team.players : [];
        const selected = players[index];

        if (!selected) return;

        const profileSnap = await getDoc(
          doc(db, "playerProfiles", `${teamId}-${index}`)
        );
        const savedProfile = profileSnap.exists() ? profileSnap.data() : {};

        setPlayer({
          ...(typeof selected === "string"
            ? { name: selected, role: "Player" }
            : selected),
          ...savedProfile,
        });
        setTeamName(team.name || team.teamName || "Royal Cricket Team");
      } catch (error) {
        console.error("Player profile error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadPlayer();
  }, [id]);


  useEffect(() => {
    return onSnapshot(collection(db, "publicMatches"), (snapshot) => {
      setMatches(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, (error) => console.error("Statistics error:", error));
  }, []);

  const name =
    typeof player === "string"
      ? player
      : player?.name || player?.playerName || "Player";

  if (loading) {
    return (
      <main className="min-h-screen bg-[#edf1ef]">
        <PublicNav />
        <p className="p-10 text-center font-bold">Loading player profile...</p>
      </main>
    );
  }

  if (!player) {
    return (
      <main className="min-h-screen bg-[#edf1ef]">
        <PublicNav />
        <div className="mx-auto max-w-3xl p-8 text-center">
          <h1 className="text-xl font-black">Player not found</h1>
          <Link className="mt-4 inline-block font-bold text-green-700" href="/players">
            ← Back to Players
          </Link>
        </div>
      </main>
    );
  }


  const battingRecords = matches.flatMap((match) =>
    (match.scoreHistory || []).filter((r: any) => r.striker === name)
      .map((r: any) => ({ ...r, matchId: match.id }))
  );

  const bowlingRecords = matches.flatMap((match) =>
    (match.scoreHistory || []).filter((r: any) => r.bowler === name)
      .map((r: any) => ({ ...r, matchId: match.id }))
  );

  const inningsMap = new Map<string, number>();
  battingRecords.forEach((r: any) => {
    const key = `${r.matchId}-${r.innings}`;
    inningsMap.set(key, (inningsMap.get(key) || 0) + (Number(r.batterRuns) || 0));
  });

  const runs = battingRecords.reduce((sum: number, r: any) => sum + (Number(r.batterRuns) || 0), 0);
  const ballsFaced = battingRecords.filter((r: any) => r.extraType !== "Wide").length;
  const dismissals = matches.reduce((sum, match) =>
    sum + (match.scoreHistory || []).filter((r: any) => r.dismissedPlayer === name).length, 0
  );
  const fours = battingRecords.filter((r: any) => Number(r.batterRuns) === 4).length;
  const sixes = battingRecords.filter((r: any) => Number(r.batterRuns) === 6).length;
  const highestScore = Math.max(0, ...Array.from(inningsMap.values()));

  const wickets = bowlingRecords.filter((r: any) => r.bowlerWicket).length;
  const bowlingBalls = bowlingRecords.filter((r: any) => r.legal).length;
  const bowlingRuns = bowlingRecords.reduce((sum: number, r: any) => {
    const total = Number(r.runs) || 0;
    const exempt = ["Bye", "Leg Bye"].includes(r.extraType) ? Number(r.extraRuns) || 0 : 0;
    return sum + total - exempt;
  }, 0);

  const bowlingMap = new Map<string, { runs: number; wickets: number }>();
  bowlingRecords.forEach((r: any) => {
    const key = `${r.matchId}-${r.innings}`;
    const current = bowlingMap.get(key) || { runs: 0, wickets: 0 };
    const exempt = ["Bye", "Leg Bye"].includes(r.extraType) ? Number(r.extraRuns) || 0 : 0;
    current.runs += (Number(r.runs) || 0) - exempt;
    if (r.bowlerWicket) current.wickets++;
    bowlingMap.set(key, current);
  });

  const bestBowling = Array.from(bowlingMap.values()).sort((a, b) =>
    b.wickets - a.wickets || a.runs - b.runs
  )[0];

  const matchIds = new Set([
    ...battingRecords.map((r: any) => r.matchId),
    ...bowlingRecords.map((r: any) => r.matchId),
  ]);

  const average = dismissals ? (runs / dismissals).toFixed(2) : "—";
  const strikeRate = ballsFaced ? ((runs / ballsFaced) * 100).toFixed(2) : "—";
  const economy = bowlingBalls ? (bowlingRuns / (bowlingBalls / 6)).toFixed(2) : "—";
  const bowlingAverage = wickets ? (bowlingRuns / wickets).toFixed(2) : "—";

  const image = player.photo || player.image || "";
  const role = player.role || "Player";
  const jersey = player.jerseyNumber || player.jersey || "—";

  return (
    <main className="min-h-screen bg-[#edf1ef] text-[#183b32]">
      <PublicNav />

      <div className="mx-auto max-w-5xl px-3 py-6 md:px-6 md:py-9">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href="/players" className="text-sm font-bold text-[#007a5e]">
            ← All Players
          </Link>
          <button
            onClick={async () => {
              const url = window.location.href;
              const text = `${name} - ${teamName} | Royal Cricket Bedauli ${url}`;
              if (navigator.share) {
                try { await navigator.share({ title: `${name} Player Profile`, text, url }); }
                catch (error) { console.log("Share cancelled", error); }
              } else {
                await navigator.clipboard.writeText(text);
                alert("Player profile link copied!");
              }
            }}
            className="rounded-xl bg-[#007a5e] px-4 py-2 text-sm font-bold text-white"
          >
            Share Player Profile
          </button>
        </div>

        <section className="overflow-hidden rounded-2xl bg-[#007a5e] text-white shadow-md">
          <div className="h-2 bg-[#ffd43b]" />
          <div className="flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left md:p-9">
            {image ? (
              <img
                src={image}
                alt={name}
                className="h-32 w-32 rounded-2xl border-4 border-white/30 object-cover"
              />
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-2xl border-4 border-white/20 bg-white/10 text-6xl">
                🏏
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-yellow-300">
                Player Profile
              </p>
              <h1 className="mt-2 break-words text-3xl font-black md:text-4xl">
                {name}
              </h1>
              <p className="mt-2 text-sm text-green-100">{teamName}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
                  {role}
                </span>
                <span className="rounded-full bg-yellow-300 px-3 py-1.5 text-xs font-black text-green-950">
                  Jersey #{jersey}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-black">Player Information</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-[#edf7f0] p-4">
              <p className="text-xs font-bold text-gray-500">PLAYER NAME</p>
              <p className="mt-1 font-extrabold">{name}</p>
            </div>
            <div className="rounded-xl bg-[#edf7f0] p-4">
              <p className="text-xs font-bold text-gray-500">TEAM</p>
              <p className="mt-1 font-extrabold">{teamName}</p>
            </div>
            <div className="rounded-xl bg-[#edf7f0] p-4">
              <p className="text-xs font-bold text-gray-500">PLAYING ROLE</p>
              <p className="mt-1 font-extrabold">{role}</p>
            </div>
            <div className="rounded-xl bg-[#edf7f0] p-4">
              <p className="text-xs font-bold text-gray-500">JERSEY NUMBER</p>
              <p className="mt-1 font-extrabold">#{jersey}</p>
            </div>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-black">Career Statistics</h2>
          <p className="mt-1 text-xs text-gray-500">Live match score history se calculated records</p>

          <h3 className="mb-3 mt-5 font-extrabold text-[#007a5e]">Batting</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Matches", matchIds.size],
              ["Runs", runs],
              ["Highest Score", highestScore],
              ["Innings", inningsMap.size],
              ["Average", average],
              ["Strike Rate", strikeRate],
              ["Fours", fours],
              ["Sixes", sixes],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-[#edf7f0] p-3">
                <p className="text-xs font-semibold text-gray-500">{label}</p>
                <p className="mt-1 text-xl font-black text-[#183b32]">{value}</p>
              </div>
            ))}
          </div>

          <h3 className="mb-3 mt-6 font-extrabold text-[#007a5e]">Bowling</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Wickets", wickets],
              ["Runs Conceded", bowlingRuns],
              ["Overs Bowled", `${Math.floor(bowlingBalls / 6)}.${bowlingBalls % 6}`],
              ["Economy", economy],
              ["Bowling Average", bowlingAverage],
              ["Best Bowling", bestBowling ? `${bestBowling.wickets}/${bestBowling.runs}` : "—"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-[#edf7f0] p-3">
                <p className="text-xs font-semibold text-gray-500">{label}</p>
                <p className="mt-1 text-xl font-black text-[#183b32]">{value}</p>
              </div>
            ))}
          </div>

          {matches.length === 0 && (
            <p className="mt-4 text-sm text-gray-500">
              Abhi public match records available nahi hain.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}


export default function PlayerProfilePage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-[#edf1ef] p-10 text-center font-bold">
        Loading player profile...
      </main>
    }>
      <PlayerProfileContent />
    </Suspense>
  );
}
