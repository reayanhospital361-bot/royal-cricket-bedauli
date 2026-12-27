"use client";

import { formatTournamentSchedule } from "@/lib/tournamentSchedule";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { collection, onSnapshot, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Team = { id: string; name: string; players?: string[] };
type Ball = {
  striker?: string;
  bowler?: string;
  batterRuns?: number;
  bowlerWicket?: boolean | string;
};
type Match = {
  id: string;
  teamA?: string;
  teamB?: string;
  teamAId?: string;
  teamBId?: string;
  status?: string;
  matchDate?: string;
  scoreHistory?: Ball[];
};

export default function PlayerProfilePage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-gray-50 p-10 text-center">
        Loading player profile...
      </main>
    }>
      <PlayerProfileContent />
    </Suspense>
  );
}

function PlayerProfileContent() {
  const params = useParams();
  const playerKey = decodeURIComponent(String(params.id || ""));
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [extraProfile, setExtraProfile] = useState<any>(null);

  useEffect(() => {
    const stopTeams = onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Team, "id">) })));
      setLoading(false);
    }, () => setLoading(false));

    const stopMatches = onSnapshot(collection(db, "publicMatches"), (snap) => {
      setMatches(snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Match, "id">) })));
    });

    return () => { stopTeams(); stopMatches(); };
  }, []);

  const profile = useMemo(() => {
    const separator = playerKey.indexOf("__");
    const teamName = separator >= 0 ? playerKey.slice(0, separator) : "";
    const playerName = separator >= 0 ? playerKey.slice(separator + 2) : playerKey;

    const team = teams.find(t => t.name === teamName);
    if (!team) return null;

    const registered = (team.players || []).some(
      p => String(p).trim().toLowerCase() === playerName.trim().toLowerCase()
    );
    if (!registered) return null;

    const playerMatches = matches.filter(m =>
      (m.teamAId === team.id || m.teamBId === team.id ||
       m.teamA === team.name || m.teamB === team.name) &&
      String(m.status || "").toLowerCase() === "completed"
    );

    let runs = 0;
    let wickets = 0;
    let highestScore = 0;
    let innings = 0;
    let notOut = 0;

    const performances = playerMatches.map(match => {
      let matchRuns = 0;
      let matchWickets = 0;
      let dismissed = false;
      let batted = false;

      (match.scoreHistory || []).forEach(ball => {
        if (String(ball.striker || "").trim().toLowerCase() === playerName.toLowerCase()) {
          matchRuns += Number(ball.batterRuns || 0);
          batted = true;
        }

        if (String(ball.bowler || "").trim().toLowerCase() === playerName.toLowerCase() &&
            Boolean(ball.bowlerWicket)) {
          matchWickets += 1;
        }
      });

      if (batted) {
        innings += 1;
        if (!dismissed) notOut += 1;
      }

      runs += matchRuns;
      wickets += matchWickets;
      highestScore = Math.max(highestScore, matchRuns);

      return {
        id: match.id,
        opponent: match.teamA === team.name ? match.teamB : match.teamA,
        runs: matchRuns,
        wickets: matchWickets,
        date: match.matchDate || "",
      };
    }).filter(m => m.runs > 0 || m.wickets > 0);

    return {
      team,
      name: playerName,
      matches: playerMatches.length,
      runs,
      wickets,
      highestScore,
      innings,
      notOut,
      average: innings - notOut > 0 ? (runs / (innings - notOut)).toFixed(2) : "—",
      performances: performances.reverse().slice(0, 10),
    };
  }, [playerKey, teams, matches]);


  useEffect(() => {
    async function loadPublicProfile() {
      if (!profile?.team?.id || !profile?.name) return;
      try {
        const id = `${profile.team.id}_${encodeURIComponent(profile.name.trim())}`;
        const snap = await getDoc(doc(db, "playerProfiles", id));
        setExtraProfile(snap.exists() ? snap.data() : null);
      } catch (error) {
        console.error("Player profile details could not load:", error);
      }
    }
    loadPublicProfile();
  }, [profile?.team?.id, profile?.name]);

  if (loading) {
    return <main className="min-h-screen bg-gray-50 p-10 text-center">Loading player profile...</main>;
  }

  if (!profile) {
    return (
      <main className="min-h-screen bg-gray-50 p-8 text-center">
        <div className="mx-auto max-w-md rounded-2xl bg-white p-8 shadow">
          <div className="text-5xl">🏏</div>
          <h1 className="mt-4 text-xl font-black">Player not found</h1>
          <Link href="/player-hub" className="mt-5 inline-block rounded-lg bg-[#009270] px-5 py-3 font-bold text-white">
            Back to Player Hub
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-800">
      <header className="bg-[#009270] px-4 py-7 text-white shadow">
        <div className="mx-auto max-w-5xl">
          <Link href="/player-hub" className="text-sm font-semibold text-green-100">← Player Hub</Link>
          <div className="mt-5 flex items-center gap-4">
            {extraProfile?.photoURL ? (
              <img
                src={extraProfile.photoURL}
                alt={profile.name}
                className="h-20 w-20 rounded-full border-2 border-amber-300 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-300 bg-white/15 text-4xl font-black">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-xs font-bold tracking-widest text-green-100">ROYAL PLAYER PROFILE</p>
              <h1 className="mt-1 text-2xl font-black sm:text-3xl">{profile.name}</h1>
              <p className="mt-1 text-sm text-green-50">{profile.team.name}</p>
            </div>
          </div>
        </div>
      </header>


      <section className="mx-auto max-w-5xl px-4 pt-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Jersey Number", extraProfile?.jerseyNumber || "—"],
            ["Player Role", extraProfile?.role || "—"],
            ["Batting Style", extraProfile?.battingStyle || "—"],
            ["Bowling Style", extraProfile?.bowlingStyle || "—"],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-green-100 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold text-gray-500">{label}</p>
              <p className="mt-2 text-sm font-extrabold text-[#009270]">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-6">
        <h2 className="mb-3 text-lg font-extrabold">Career Overview</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            ["Matches", profile.matches],
            ["Total Runs", profile.runs],
            ["Highest Score", profile.highestScore],
            ["Total Wickets", profile.wickets],
            ["Batting Innings", profile.innings],
            ["Batting Average", profile.average],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-green-100 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold text-gray-500">{label}</p>
              <p className="mt-2 text-2xl font-black text-[#009270]">{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-extrabold">Recent Match Performance</h2>
          {profile.performances.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              No player performance recorded in completed matches yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {profile.performances.map((m, i) => (
                <div key={`${m.id}-${i}`} className="rounded-xl bg-gray-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">vs {m.opponent || "Opponent"}</p>
                    <p className="text-xs text-gray-500">{m.date}</p>
                  </div>
                  <div className="mt-3 flex gap-5 text-sm">
                    <p><strong className="text-[#009270]">{m.runs}</strong> Runs</p>
                    <p><strong className="text-amber-600">{m.wickets}</strong> Wickets</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-gray-500">
          Statistics are calculated from available saved score history.
        </p>
        <div className="mt-5 text-center">
          <Link href="/player-hub" className="rounded-lg bg-[#009270] px-6 py-3 font-bold text-white">
            All Players
          </Link>
        </div>
      </section>

      <footer className="bg-[#007a5e] px-4 py-5 text-center text-sm text-white">
        © 2026 Royal Cricket Bedauli • Kapilvastu, Nepal
      </footer>
    </main>
  );
}
