"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicNav } from "@/components/PublicShell";

type Player = {
  id: string;
  name: string;
  team: string;
  role: string;
  photo: string;
  runs: number;
  wickets: number;
  balls: number;
  dismissals: number;
  fours: number;
  sixes: number;
  bowlingBalls: number;
  bowlingRuns: number;
  matches: Set<string>;
  tournamentRuns: number;
  tournamentWickets: number;
  history: { match: string; runs: number; wickets: number }[];
};

export default function RankingsPage() {
  const [teams, setTeams] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [matches, setMatches] = useState<any[]>([]);
  const [tab, setTab] = useState("batting");
  const [tournament, setTournament] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const a = onSnapshot(collection(db, "teams"), s =>
      setTeams(s.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const b = onSnapshot(collection(db, "playerProfiles"), s => {
      const data: Record<string, any> = {};
      s.docs.forEach(d => data[d.id] = d.data());
      setProfiles(data);
    });
    const c = onSnapshot(collection(db, "publicMatches"), s => {
      setMatches(s.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));

    return () => { a(); b(); c(); };
  }, []);

  const tournaments = useMemo(() => [
    "All",
    ...Array.from(new Set(matches.map(m => m.tournament).filter(Boolean)))
  ], [matches]);

  const players = useMemo(() => {
    const result: Player[] = [];

    teams.forEach(team => {
      (team.players || []).forEach((item: any, index: number) => {
        const name = typeof item === "string"
          ? item : item?.name || item?.playerName || "";
        if (!name) return;

        const profile = profiles[`${team.id}-${index}`] || {};
        const p: Player = {
          id: `${team.id}-${index}`,
          name,
          team: team.name || team.teamName || "Royal Cricket Team",
          role: profile.role || item?.role || "Player",
          photo: profile.photo || profile.image || item?.photo || "",
          runs: 0, wickets: 0, balls: 0, dismissals: 0,
          fours: 0, sixes: 0, bowlingBalls: 0, bowlingRuns: 0,
          matches: new Set(),
          tournamentRuns: 0,
          tournamentWickets: 0,
          history: []
        };

        matches.forEach(match => {
          const battingBefore = p.runs;
          const wicketsBefore = p.wickets;

          (match.scoreHistory || []).forEach((r: any) => {
            if (r.striker === name) {
              const batterRuns = Number(r.batterRuns) || 0;
              p.runs += batterRuns;
              if (r.extraType !== "Wide") p.balls++;
              if (batterRuns === 4) p.fours++;
              if (batterRuns === 6) p.sixes++;
              p.matches.add(match.id);
            }

            if (r.dismissedPlayer === name) p.dismissals++;

            if (r.bowler === name) {
              if (r.bowlerWicket) p.wickets++;
              if (r.legal) p.bowlingBalls++;
              const total = Number(r.runs) || 0;
              const exempt = ["Bye", "Leg Bye"].includes(r.extraType)
                ? Number(r.extraRuns) || 0 : 0;
              p.bowlingRuns += total - exempt;
              p.matches.add(match.id);
            }
          });

          const matchRuns = p.runs - battingBefore;
          const matchWickets = p.wickets - wicketsBefore;

          if (matchRuns || matchWickets) {
            p.history.push({
              match: match.tournament || match.id,
              runs: matchRuns,
              wickets: matchWickets
            });
          }

          if (tournament === "All" || match.tournament === tournament) {
            p.tournamentRuns += matchRuns;
            p.tournamentWickets += matchWickets;
          }
        });

        result.push(p);
      });
    });

    return result;
  }, [teams, profiles, matches, tournament]);

  const batting = [...players].sort((a, b) => b.runs - a.runs);
  const bowling = [...players].filter(p => p.bowlingBalls > 0)
    .sort((a, b) => b.wickets - a.wickets || a.bowlingRuns - b.bowlingRuns);
  const average = [...players].filter(p => p.dismissals > 0)
    .sort((a, b) => b.runs / b.dismissals - a.runs / a.dismissals);
  const strikeRate = [...players].filter(p => p.balls > 0)
    .sort((a, b) => b.runs / b.balls - a.runs / a.balls);
  const economy = [...players].filter(p => p.bowlingBalls > 0)
    .sort((a, b) =>
      a.bowlingRuns / (a.bowlingBalls / 6) -
      b.bowlingRuns / (b.bowlingBalls / 6)
    );
  const allRounders = [...players].sort((a, b) =>
    (b.tournamentRuns + b.tournamentWickets * 20) -
    (a.tournamentRuns + a.tournamentWickets * 20)
  );

  const lists: Record<string, Player[]> = {
    batting, bowling, average, strikeRate, economy, allRounders
  };
  const titles: Record<string, string> = {
    batting: "Top 10 Batsmen",
    bowling: "Top 10 Bowlers",
    average: "Batting Average",
    strikeRate: "Strike Rate",
    economy: "Best Bowling Economy",
    allRounders: "Best All-Rounders"
  };

  const current = (lists[tab] || batting).slice(0, 10);
  const topRuns = Math.max(1, ...batting.map(p => p.runs));
  const bestPlayer = allRounders[0];

  function metric(p: Player) {
    if (tab === "batting") return `${p.runs} Runs`;
    if (tab === "bowling") return `${p.wickets} Wickets`;
    if (tab === "average") return p.dismissals
      ? (p.runs / p.dismissals).toFixed(2) : "-";
    if (tab === "strikeRate") return p.balls
      ? ((p.runs / p.balls) * 100).toFixed(2) : "-";
    if (tab === "economy") return p.bowlingBalls
      ? (p.bowlingRuns / (p.bowlingBalls / 6)).toFixed(2) : "-";
    return `${p.tournamentRuns + p.tournamentWickets * 20} Points`;
  }

  return (
    <main className="min-h-screen bg-[#eef1ef] text-[#183b32]">
      <PublicNav />
      <div className="mx-auto max-w-6xl px-3 py-6 md:px-6 md:py-9">
        <section className="rounded-2xl bg-[#007a5e] p-6 text-white shadow-md md:p-8">
          <p className="text-xs font-black uppercase tracking-widest text-yellow-300">
            Royal Cricket Bedauli
          </p>
          <h1 className="mt-2 text-3xl font-black md:text-4xl">
            Advanced Player Rankings
          </h1>
          <p className="mt-2 text-sm text-green-50">
            Player performance, records aur tournament leaderboard.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-2xl font-black text-yellow-300">{players.length}</p>
              <p className="text-xs">Registered Players</p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-2xl font-black text-yellow-300">{matches.length}</p>
              <p className="text-xs">Public Matches</p>
            </div>
            <div className="col-span-2 rounded-xl bg-white/10 p-4 sm:col-span-1">
              <p className="text-2xl font-black text-yellow-300">{bestPlayer?.name || "-"}</p>
              <p className="text-xs">Leading All-Rounder</p>
            </div>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <label className="text-sm font-extrabold">Tournament Filter</label>
          <select
            value={tournament}
            onChange={e => setTournament(e.target.value)}
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white p-3 text-sm"
          >
            {tournaments.map(t => <option key={t} value={t}>{t === "All" ? "All Tournaments" : t}</option>)}
          </select>
          <p className="mt-2 text-xs text-gray-500">
            Tournament filter All-Rounder points aur selected tournament ke records par apply hota hai.
          </p>
        </section>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            ["batting", "🏏 Top Batsmen"],
            ["bowling", "🎯 Top Bowlers"],
            ["average", "📊 Average"],
            ["strikeRate", "⚡ Strike Rate"],
            ["economy", "🎳 Economy"],
            ["allRounders", "⭐ All-Rounders"]
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`rounded-xl px-3 py-3 text-sm font-extrabold ${
                tab === value ? "bg-[#007a5e] text-white" : "border border-gray-200 bg-white text-[#007a5e]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-black">{titles[tab]}</h2>
          <p className="mt-1 text-xs text-gray-500">Top 10 players • Live score history</p>

          {loading ? <p className="py-10 text-center">Loading rankings...</p> :
            current.length === 0 ? <p className="py-10 text-center text-gray-500">Abhi records available nahi hain.</p> :
            <div className="mt-5 space-y-3">
              {current.map((p, i) => {
                const barValue = tab === "batting" ? p.runs :
                  tab === "bowling" ? p.wickets :
                  tab === "allRounders" ? p.tournamentRuns + p.tournamentWickets * 20 : 0;
                const max = Math.max(1, ...current.map(x =>
                  tab === "batting" ? x.runs :
                  tab === "bowling" ? x.wickets :
                  x.tournamentRuns + x.tournamentWickets * 20
                ));
                return (
                  <Link
                    href={`/players/${encodeURIComponent(p.id)}`}
                    key={p.id}
                    className="block rounded-xl border border-gray-100 p-3 hover:border-green-300 hover:bg-green-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-yellow-100 font-black text-yellow-800">
                        {i + 1}
                      </div>
                      {p.photo ? <img src={p.photo} alt={p.name} className="h-12 w-12 rounded-xl object-cover" /> :
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-2xl">🏏</div>}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-extrabold">{p.name}</p>
                        <p className="truncate text-xs text-gray-500">{p.team} • {p.role}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-black text-[#007a5e]">{metric(p)}</p>
                        <p className="text-[10px] text-gray-500">{p.matches.size} Matches</p>
                      </div>
                    </div>
                    {["batting", "bowling", "allRounders"].includes(tab) && (
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-[#009270]" style={{ width: `${barValue / max * 100}%` }} />
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap gap-x-4 text-[11px] text-gray-500">
                      <span>Runs: {p.runs}</span>
                      <span>Wickets: {p.wickets}</span>
                      <span>Average: {p.dismissals ? (p.runs / p.dismissals).toFixed(2) : "-"}</span>
                      <span>SR: {p.balls ? (p.runs / p.balls * 100).toFixed(2) : "-"}</span>
                      <span>Economy: {p.bowlingBalls ? (p.bowlingRuns / (p.bowlingBalls / 6)).toFixed(2) : "-"}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          }
        </section>

        <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-black">Performance Graph – Top 10 Run Scorers</h2>
          <p className="mt-1 text-xs text-gray-500">Runs comparison based on available score history.</p>
          <div className="mt-5 space-y-4">
            {batting.slice(0, 10).map((p, i) => (
              <div key={p.id}>
                <div className="mb-1 flex justify-between gap-2 text-xs">
                  <span className="truncate font-bold">{i + 1}. {p.name}</span>
                  <span className="font-black">{p.runs}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-[#009270]" style={{ width: `${p.runs / topRuns * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-yellow-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-black uppercase tracking-widest text-yellow-700">Tournament Award</p>
          <h2 className="mt-1 text-xl font-black">Best Player of Tournament</h2>
          <p className="mt-1 text-xs text-gray-500">
            Calculation: Runs + 20 points per wicket. Selected tournament ke records par based.
          </p>
          {bestPlayer ? (
            <Link href={`/players/${encodeURIComponent(bestPlayer.id)}`} className="mt-4 flex items-center gap-3 rounded-xl bg-[#edf7f0] p-4">
              {bestPlayer.photo ? <img src={bestPlayer.photo} alt={bestPlayer.name} className="h-14 w-14 rounded-xl object-cover" /> :
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-3xl">🏆</div>}
              <div className="min-w-0 flex-1">
                <p className="font-black">{bestPlayer.name}</p>
                <p className="text-xs text-gray-500">{bestPlayer.team}</p>
                <p className="mt-1 text-xs font-bold text-[#007a5e]">
                  {bestPlayer.tournamentRuns} Runs • {bestPlayer.tournamentWickets} Wickets
                </p>
              </div>
              <span className="text-lg font-black text-[#007a5e]">
                {bestPlayer.tournamentRuns + bestPlayer.tournamentWickets * 20}
              </span>
            </Link>
          ) : <p className="mt-3 text-sm text-gray-500">Records available nahi hain.</p>}
        </section>
      </div>
    </main>
  );
}
