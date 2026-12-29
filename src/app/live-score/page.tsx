"use client";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";
import CricbuzzSquadsView from "@/components/CricbuzzSquadsView";

import ScorecardExtras from "@/components/ScorecardExtras";


import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type InningsScore = {
  runs?: number;
  wickets?: number;
  balls?: number;
  battingTeam?: string;
};

type BallRecord = {
  innings?: number;
  label?: string;
  striker?: string;
  bowler?: string;
  batterRuns?: number;
  extraRuns?: number;
  extraType?: string;
  extrasType?: string;
  runs?: number;
  legal?: boolean;
  wicket?: boolean;
  wicketType?: string;
  dismissedPlayer?: string;
  bowlerWicket?: boolean;
};

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  tournament?: string;
  venue?: string;
  matchDate?: string;
  overs?: number;
  status?: string;
  liveScore?: {
    runs?: number;
    wickets?: number;
    balls?: number;
    innings?: number;
  };
  inningsScores?: Record<string, InningsScore>;
  currentBattingTeam?: string;
  winner?: string;
  result?: string;
  scoreHistory?: BallRecord[];
  playerOfMatch?: string;
  playerOfMatchPhoto?: string;
  customCommentary?: { id?: number; time?: string; tag?: string; text?: string }[];
};

type TabType = "Info" | "Live" | "Scorecard" | "Squads" | "Overs" | "Graphs";

function oversText(balls = 0) {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

function runRate(runs = 0, balls = 0) {
  if (balls <= 0) return "0.00";
  return ((runs * 6) / balls).toFixed(2);
}

function shortTeamName(name = "") {
  const clean = name.trim();
  if (!clean) return "TEAM";
  const words = clean.split(/\s+/);
  if (words.length === 1) return clean.slice(0, 4).toUpperCase();
  return words
    .map((w) => w[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
}


function __pickOneMatch<T extends { id?: string; status?: string; result?: string }>(arr: T[]): T[] {
  if (typeof window !== "undefined") {
    const mid = new URLSearchParams(window.location.search).get("matchId");
    if (mid) {
      const found = arr.find((m) => m.id === mid);
      if (found) return [found];
    }
  }
  const live = arr.filter((m) => String(m.status || "").toLowerCase() === "live");
  if (live.length > 0) return live.slice(0, 1);
  const done = arr.filter((m) => {
    const st = String(m.status || "").toLowerCase();
    return st === "completed" || st === "finished" || Boolean(m.result);
  });
  return (done.length > 0 ? done : arr).slice(0, 1);
}

function scT(d:any,n:number){const c=Number(d?.innings||1);if(c===2)return String((n===1?d?.bowling:d?.batting)||"Team "+n);const f=d?.firstInnings?.battingTeam||d?.firstInnings?.team,x=d?.secondInnings?.battingTeam||d?.secondInnings?.team;return String((n===1?f||d?.batting:x||d?.bowling)||"Team "+n);}
function scS(t:string){const w=t.trim().split(/\s+/).filter(Boolean);return(w.length>1?w.map(x=>x[0]).join(""):t.slice(0,3)).toUpperCase();}
export default function PublicLiveScore() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMatchId, setSelectedMatchId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<TabType>("Live");
  const [scorecardInnings, setScorecardInnings] = useState<number>(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [playerPhotos, setPlayerPhotos] = useState<Record<string, string>>({});

  useEffect(() => {
    const map1: Record<string, string> = {};
    const map2: Record<string, string> = {};
    const sync = () => setPlayerPhotos({ ...map1, ...map2 });
    const extract = (snap: { docs: { data: () => Record<string, string> }[] }, target: Record<string, string>) => {
      Object.keys(target).forEach((k) => delete target[k]);
      snap.docs.forEach((d) => {
        const data = d.data();
        const name = (data.name || data.playerName || data.fullName || "").trim().toLowerCase();
        const photo = data.photo || data.photoUrl || data.photoURL || data.image || data.imageUrl || data.avatar || "";
        if (name && photo) target[name] = photo;
      });
      sync();
    };
    const u1 = onSnapshot(collection(db, "players"), (snap) => extract(snap as never, map1), () => {});
    const u2 = onSnapshot(collection(db, "playerProfiles"), (snap) => extract(snap as never, map2), () => {});
    return () => { u1(); u2(); };
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "publicMatches"),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as Match[];
        setMatches(__pickOneMatch(list));
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Live score error:", err);
        setError("Live score load nahi ho saka. Please refresh karein.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const sortedMatches = useMemo(() => {
    return [...matches].sort((a, b) => {
      const rank = (status = "") =>
        status === "Live" ? 0 : status === "Upcoming" ? 1 : 2;
      return rank(a.status) - rank(b.status);
    });
  }, [matches]);

  const currentMatch = useMemo(() => {
    if (!sortedMatches.length) return null;
    return (
      sortedMatches.find((m) => m.id === selectedMatchId) || sortedMatches[0]
    );
  }, [sortedMatches, selectedMatchId]);

  useEffect(() => {
    if (currentMatch) {
      setScorecardInnings(currentMatch.liveScore?.innings || 1);
    }
  }, [currentMatch?.id, currentMatch?.liveScore?.innings]);

  const matchData = useMemo(() => {
    if (!currentMatch) return null;

    const m = currentMatch;
    const s = m.liveScore || {};
    const innings = s.innings || 1;
    const tossMeta = m as Record<string, any>;
  const teamALow = String(m.teamA || "").trim().toLowerCase();
  const teamBLow = String(m.teamB || "").trim().toLowerCase();
  const explicitBatLow = String(tossMeta.battingTeam || "").trim().toLowerCase();
  const tossWinLow = String(tossMeta.tossWinner || "").trim().toLowerCase();
  const tossDecLow = String(tossMeta.tossDecision || "").trim().toLowerCase();
  let isTeamBBatting = m.currentBattingTeam === "B";
  const sAny = s as Record<string, any>;
  const fiObj = (m.inningsScores?.["1"] || tossMeta.firstInnings) as Record<string, any> | undefined;
  const siObj = (m.inningsScores?.["2"] || tossMeta.secondInnings) as Record<string, any> | undefined;
  const isB = (v: unknown) => { const x = String(v || "").trim().toLowerCase();
    return x && x === teamBLow ? true : x && x === teamALow ? false : null; };
  const twB = isB(tossWinLow);
  const tossB = tossDecLow.includes("bowl") ? (twB !== null ? !twB : null) : (tossDecLow.includes("bat") ? twB : null);
  const fiB = isB(fiObj?.battingTeam || fiObj?.team);
  const picked = innings === 2
    ? (tossB !== null ? !tossB : fiB !== null ? !fiB : (isB(siObj?.battingTeam || siObj?.team) ?? isB(sAny.battingTeam) ?? isB(explicitBatLow)))
    : (isB(sAny.battingTeam) ?? isB(explicitBatLow) ?? tossB);
  if (picked !== null) isTeamBBatting = picked;
  const batting = isTeamBBatting ? m.teamB : m.teamA;
  const bowling = isTeamBBatting ? m.teamA : m.teamB;

    const runs = s.runs || 0;
    const wickets = s.wickets || 0;
    const balls = s.balls || 0;
    const totalOvers = m.overs || 0;
    const totalBalls = totalOvers * 6;
    const ballsRemaining = Math.max(totalBalls - balls, 0);
    const oversLeftText =
      totalBalls > 0
        ? `${Math.floor(ballsRemaining / 6)}.${ballsRemaining % 6}`
        : "-";

    const firstInnings = m.inningsScores?.["1"] || (m as any).firstInnings;
    const secondInnings = m.inningsScores?.["2"] || (m as any).secondInnings;

    const target =
      innings === 2 && firstInnings ? (firstInnings.runs || 0) + 1 : 0;
    const runsNeeded = Math.max(target - runs, 0);
    const requiredRate =
      innings === 2 && ballsRemaining > 0
        ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
        : innings === 2 && runsNeeded > 0
          ? "N/A"
          : "0.00";

    const buildInningsStats = (innNum: number) => {
      const history = (m.scoreHistory || []).filter(
        (ball) => Number(ball.innings || 1) === innNum
      );

      const battingStats: Record<
        string,
        {
          runs: number;
          balls: number;
          fours: number;
          sixes: number;
          out: boolean;
          dismissal: string;
        }
      > = {};

      const bowlingStats: Record<
        string,
        {
          balls: number;
          runs: number;
          wickets: number;
          maidens: number;
        }
      > = {};

      const fallOfWickets: {
        score: number;
        over: string;
        player: string;
        type: string;
      }[] = [];

      let runningScore = 0;
      let runningBalls = 0;
      let partnershipRuns = 0;
      let partnershipBalls = 0;

      const overSummaries: {
        overNumber: number;
        runs: number;
        wickets: number;
        bowler: string;
        balls: string[];
      }[] = [];

      let currentOverLegal = 0;
      let currentOverRuns = 0;
      let currentOverWickets = 0;
      let currentOverBowler = "";
      let currentOverPills: string[] = [];

      history.forEach((ball) => {
        const batter = ball.striker || "Batter";
        const bowlerName = ball.bowler || "Bowler";
        const batterRuns = Number(ball.batterRuns || 0);
        const extraRuns = Number(ball.extraRuns || 0);
        const ballTotal = typeof ball.runs === "number" ? ball.runs : Number(ball.batterRuns || 0) + extraRuns;
        const extraType = String(
          ball.extraType || ball.extrasType || ""
        ).toLowerCase();
        const isWide = extraType.includes("wide");
        const isBye = extraType.includes("bye") || extraType.includes("leg");

        if (!battingStats[batter]) {
          battingStats[batter] = {
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            out: false,
            dismissal: "not out",
          };
        }

        battingStats[batter].runs += batterRuns;
        if (!isWide) battingStats[batter].balls += 1;
        if (batterRuns === 4) battingStats[batter].fours += 1;
        if (batterRuns === 6) battingStats[batter].sixes += 1;

        if (!bowlingStats[bowlerName]) {
          bowlingStats[bowlerName] = {
            balls: 0,
            runs: 0,
            wickets: 0,
            maidens: 0,
          };
        }

        if (ball.legal) bowlingStats[bowlerName].balls += 1;
        if (!isBye) bowlingStats[bowlerName].runs += ballTotal;
        if (ball.bowlerWicket) bowlingStats[bowlerName].wickets += 1;

        runningScore += ballTotal;
        partnershipRuns += ballTotal;
        if (ball.legal) {
          runningBalls += 1;
          partnershipBalls += 1;
          currentOverLegal += 1;
        }

        currentOverBowler = bowlerName;
        currentOverRuns += ballTotal;

        let pill = String(ballTotal);
        if (ball.wicket) {
          pill = "W";
          currentOverWickets += 1;
        } else if (isWide) {
          pill = extraRuns > 1 ? `${extraRuns}Wd` : "Wd";
        } else if (extraType.includes("no")) {
          pill = "Nb";
        }
        currentOverPills.push(pill);

        if (ball.wicket) {
          const dismissed = ball.dismissedPlayer || batter;
          if (battingStats[dismissed]) {
            battingStats[dismissed].out = true;
            battingStats[dismissed].dismissal = `${ball.wicketType || "out"} b ${bowlerName}`;
          }
          fallOfWickets.push({
            score: runningScore,
            over: oversText(runningBalls),
            player: dismissed,
            type: ball.wicketType || "Wicket",
          });
          partnershipRuns = 0;
          partnershipBalls = 0;
        }

        if (currentOverLegal === 6) {
          if (currentOverRuns === 0 && bowlingStats[currentOverBowler]) {
            bowlingStats[currentOverBowler].maidens += 1;
          }
          overSummaries.push({
            overNumber: overSummaries.length + 1,
            runs: currentOverRuns,
            wickets: currentOverWickets,
            bowler: currentOverBowler,
            balls: [...currentOverPills],
          });
          currentOverLegal = 0;
          currentOverRuns = 0;
          currentOverWickets = 0;
          currentOverPills = [];
        }
      });

      if (currentOverPills.length > 0) {
        overSummaries.push({
          overNumber: overSummaries.length + 1,
          runs: currentOverRuns,
          wickets: currentOverWickets,
          bowler: currentOverBowler,
          balls: [...currentOverPills],
        });
      }
      const lastBall = history[history.length - 1];
      const activeStriker = lastBall?.striker || "";
      const activeBowler = lastBall?.bowler || "";

      const battingRows = Object.entries(battingStats);
      const bowlingRows = Object.entries(bowlingStats);

      const notOutBatters = battingRows.filter(([, st]) => !st.out);
      const liveBatters =
        notOutBatters.length > 0
          ? notOutBatters.slice(-2)
          : battingRows.slice(-2);

      const liveBowler =
        bowlingRows.find(([name]) => name === activeBowler) ||
        bowlingRows[bowlingRows.length - 1] ||
        null;

      let legalCounter = 0;
      const commentary = history
        .map((ball, index) => {
          if (ball.legal) legalCounter += 1;
          const overTag = `${Math.floor((legalCounter - 1) / 6)}.${
            ((legalCounter - 1) % 6) + 1
          }`;
          const batter = ball.striker || "Batter";
          const bowler = ball.bowler || "Bowler";
          const batterRuns = Number(ball.batterRuns || 0);
          const extraRuns = Number(ball.extraRuns || 0);
          const totalRuns = typeof ball.runs === "number" ? ball.runs : Number(ball.batterRuns || 0) + extraRuns;
          const extraType = String(ball.extraType || ball.extrasType || "");

          let text = `${bowler} to ${batter}, ${totalRuns} run${
            totalRuns === 1 ? "" : "s"
          }.`;
          if (ball.wicket) {
            text = `${bowler} to ${batter}, OUT! ${
              ball.dismissedPlayer || batter
            } dismissed (${ball.wicketType || "Wicket"}).`;
          } else if (batterRuns === 6) {
            text = `${bowler} to ${batter}, SIX! Clean strike over the boundary ropes.`;
          } else if (batterRuns === 4) {
            text = `${bowler} to ${batter}, FOUR! Finds the gap nicely to the fence.`;
          } else if (extraRuns > 0) {
            text = `${bowler} to ${batter}, ${
              extraType || "Extra"
            } (${totalRuns} run${totalRuns === 1 ? "" : "s"}).`;
          } else if (totalRuns === 0) {
            text = `${bowler} to ${batter}, no run. Good tight delivery.`;
          }

      return {
            id: index,
            overTag: legalCounter > 0 ? overTag : "0.0",
            text,
            isWicket: Boolean(ball.wicket),
            isBoundary: batterRuns === 4 || batterRuns === 6,
            runs: totalRuns,
          };
        })
        .reverse();

      return {
        history,
        battingRows,
        bowlingRows,
        liveBatters,
        liveBowler,
        activeStriker,
        fallOfWickets,
        partnershipRuns,
        partnershipBalls,
        overSummaries,
        commentary,
      };
    };

    const currentStats = buildInningsStats(innings);
    const selectedScorecardStats = buildInningsStats(scorecardInnings);

    let teamAProb = 50;
    if (m.status === "Completed") {
      teamAProb = m.winner === m.teamA ? 100 : m.winner === m.teamB ? 0 : 50;
    } else if (innings === 2 && target > 0) {
      const crr = balls > 0 ? (runs * 6) / balls : 6;
      const rrr = ballsRemaining > 0 ? (runsNeeded * 6) / ballsRemaining : 20;
      let battingProb = 50 + (crr - rrr) * 6 - wickets * 4;
      battingProb = Math.max(8, Math.min(92, Math.round(battingProb)));
      teamAProb =
        isTeamBBatting ? 100 - battingProb : battingProb;
    } else if (balls > 0) {
      const crr = (runs * 6) / balls;
      let battingProb = 50 + (crr - 7) * 4 - wickets * 4;
      battingProb = Math.max(15, Math.min(85, Math.round(battingProb)));
      teamAProb =
        isTeamBBatting ? 100 - battingProb : battingProb;
    }
    const teamBProb = 100 - teamAProb;

    let statusLine = `${m.status || "Upcoming"} · ${m.venue || "Bedauli Ground"}`;
    if (m.status === "Completed" && m.result) {
      statusLine = m.result;
    } else if (m.status === "Live") {
      if (innings === 2 && target > 0) {
        statusLine = `${batting} need ${runsNeeded} runs in ${ballsRemaining} balls`;
      } else {
        const tossW = String(tossMeta.tossWinner || "").trim();
      const tossD = String(tossMeta.tossDecision || "").trim().toLowerCase();
      if (innings === 1 && tossW && tossD) {
        statusLine = `Innings 1: ${tossW} opted to ${tossD.includes("bowl") ? "bowl" : "bat"}`;
      } else {
        statusLine = `Innings ${innings}: ${batting} batting`;
      }
      }
    } else if (m.status === "Upcoming") {
      statusLine = `Upcoming · ${m.matchDate || "Schedule TBA"}`;
    }


    // Auto Player of the Match calculation (all innings)
    const potmMap: Record<string, { runs: number; balls: number; wickets: number; points: number }> = {};
    (m.scoreHistory || []).forEach((ball) => {
      const batter = ball.striker;
      const bowler = ball.bowler;
      const bRuns = Number(ball.batterRuns || 0);
      const extraType = String(ball.extraType || ball.extrasType || "").toLowerCase();
      if (batter) {
        if (!potmMap[batter]) potmMap[batter] = { runs: 0, balls: 0, wickets: 0, points: 0 };
        potmMap[batter].runs += bRuns;
        if (!extraType.includes("wide")) potmMap[batter].balls += 1;
        potmMap[batter].points += bRuns + (bRuns === 4 ? 1 : bRuns === 6 ? 2 : 0);
      }
      if (bowler && ball.bowlerWicket) {
        if (!potmMap[bowler]) potmMap[bowler] = { runs: 0, balls: 0, wickets: 0, points: 0 };
        potmMap[bowler].wickets += 1;
        potmMap[bowler].points += 25;
      }
    });
    const bestEntry = Object.entries(potmMap).sort((a, b) => b[1].points - a[1].points)[0];
    const autoPotm =
      bestEntry && bestEntry[1].points > 0
        ? {
            name: bestEntry[0],
            summary: [
              bestEntry[1].runs > 0 ? `${bestEntry[1].runs} runs (${bestEntry[1].balls}b)` : "",
              bestEntry[1].wickets > 0 ? `${bestEntry[1].wickets} wkt${bestEntry[1].wickets > 1 ? "s" : ""}` : "",
            ]
              .filter(Boolean)
              .join(" · "),
          }
        : null;

    return {
      m,
      innings,
      batting,
      bowling,
      runs,
      wickets,
      balls,
      totalOvers,
      ballsRemaining,
      oversLeftText,
      firstInnings,
      secondInnings,
      target,
      runsNeeded,
      requiredRate,
      teamAProb,
      teamBProb,
      statusLine,
      currentStats,
      selectedScorecardStats,
      autoPotm,
    };
  }, [currentMatch, scorecardInnings]);

  const liveCount = matches.filter((m) => m.status === "Live").length;

  return (
    <div className="min-h-screen bg-[#f2f4f3] pb-20 font-sans text-[#222222]">
      <header className="sticky top-0 z-40 bg-[#009270] text-white shadow-sm">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between px-3.5 py-3">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Open menu"
              className="rounded p-1 hover:bg-white/10"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            <a href="/" className="flex items-center gap-1 text-xl font-black tracking-tight">
              <span>royal</span>
              <span className="rounded-full bg-white px-1.5 py-0.5 text-sm font-black text-[#009270]">
                cric
              </span>
              <span>bedauli</span>
            </a>

            <a
              href="/admin"
              className="rounded-full bg-white px-3.5 py-1 text-xs font-extrabold tracking-wide text-[#009270] shadow-sm transition hover:bg-green-50"
            >
              ADMIN
            </a>
          </div>

          {menuOpen && (
            <nav className="border-t border-white/15 bg-[#007a5e] px-4 py-3 text-sm font-semibold">
              <div className="grid grid-cols-2 gap-2">
                <a href="/" className="rounded px-2 py-1.5 hover:bg-white/10">Home</a>
                <a href="/live-score" className="rounded bg-white/15 px-2 py-1.5">Live Score</a>
                <a href="/matches" className="rounded px-2 py-1.5 hover:bg-white/10">All Matches</a>
                <a href="/points-table" className="rounded px-2 py-1.5 hover:bg-white/10">Points Table</a>
                <a href="/teams" className="rounded px-2 py-1.5 hover:bg-white/10">Teams</a>
                <a href="/players" className="rounded px-2 py-1.5 hover:bg-white/10">Players</a>
                <a href="/records" className="rounded px-2 py-1.5 hover:bg-white/10">Records</a>
                <a href="/admin/commentary" className="rounded px-2 py-1.5 text-yellow-200 hover:bg-white/10">Post Commentary</a>
              </div>
            </nav>
          )}

          {matchData && (
            <div className="flex items-start justify-between gap-2 px-3.5 pb-2 pt-0.5">
              <h1 className="text-[14px] font-medium leading-snug text-white/95">
                {matchData.m.teamA} vs {matchData.m.teamB},{" "}
                {matchData.m.tournament || "Royal Cricket Bedauli"} -{" "}
                {activeTab === "Live" ? "Commentary" : activeTab}
              </h1>
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 5C7 5 2.73 8.11 1 12c1.73 3.89 6 7 11 7s9.27-3.11 11-7c-1.73-3.89-6-7-11-7zm0 11.5A4.5 4.5 0 1112 7.5a4.5 4.5 0 010 9z" />
                </svg>
                {liveCount > 0 ? `${liveCount} LIVE` : `${matches.length}`}
              </span>
            </div>
          )}

          <div className="flex overflow-x-auto px-2 no-scrollbar">
            {(
              ["Info", "Live", "Scorecard", "Squads", "Overs", "Graphs"] as TabType[]
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 border-b-[3px] px-3.5 py-2.5 text-[13px] font-semibold transition ${
                  activeTab === tab
                    ? "border-white text-white"
                    : "border-transparent text-white/80 hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl bg-white shadow-sm">
        {sortedMatches.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto border-b border-gray-200 bg-[#f7f9f8] px-3 py-2">
            {sortedMatches.map((m) => {
              const isSelected = currentMatch?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMatchId(m.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                    isSelected
                      ? "border-[#009270] bg-[#009270] text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:border-[#009270]"
                  }`}
                >
                  {m.status === "Live" && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-yellow-300" : "bg-red-500"
                      }`}
                    />
                  )}
                  <span>
                    {shortTeamName(m.teamA)} vs {shortTeamName(m.teamB)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {loading && (
          <div className="p-10 text-center text-sm font-semibold text-[#009270]">
            <p className="animate-pulse">Live score load ho raha hai...</p>
          </div>
        )}

        {error && (
          <div className="m-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {!loading && !matchData && (
          <div className="p-10 text-center">
            <div className="mb-2 text-4xl">🏏</div>
            <h2 className="text-base font-bold text-gray-800">
              Abhi koi match live nahi hai
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Match publish hone par yahan automatically live dikhai dega.
            </p>
          </div>
        )}
        {!loading && matchData && (
          <>
            {activeTab === "Live" && (
              <div>
                <div className="px-4 pb-3 pt-3.5">
                  <p className="text-[13px] font-medium text-[#b91c1c]">
                    {matchData.statusLine}
                  </p>

                  {matchData.innings === 2 && matchData.firstInnings && (
                    <div className="mt-2 flex items-baseline gap-2 text-sm text-gray-600">
                      <span className="font-bold text-gray-800">
                        {shortTeamName(
                          matchData.bowling || matchData.firstInnings.battingTeam || (matchData.firstInnings as any).team
                        )}
                      </span>
                      <span className="font-bold text-gray-900">
                        {matchData.firstInnings.runs || 0}-
                        {matchData.firstInnings.wickets || 0}
                      </span>
                      <span className="text-xs text-gray-500">
                        ({oversText(matchData.firstInnings.balls || 0)})
                      </span>
                    </div>
                  )}

                  <div className="mt-2">
                    <p className="text-[15px] font-bold uppercase tracking-wide text-[#222222]">
                      {matchData.batting}
                    </p>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="text-[32px] font-extrabold leading-none tracking-tight text-[#111111]">
                        {matchData.runs}-{matchData.wickets}
                      </span>
                      <span className="text-[17px] font-normal text-gray-500">
                        ({oversText(matchData.balls)})
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px]">
                    <div>
                      <span className="text-gray-500">CRR </span>
                      <span className="font-bold text-[#222222]">
                        {runRate(matchData.runs, matchData.balls)}
                      </span>
                    </div>

                    {matchData.innings === 2 && matchData.target > 0 ? (
                      <>
                        <div>
                          <span className="text-gray-500">REQ </span>
                          <span className="font-bold text-[#222222]">
                            {matchData.requiredRate}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">TARGET </span>
                          <span className="font-bold text-[#222222]">
                            {matchData.target}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div>
                        <span className="text-gray-500">OVS LEFT </span>
                        <span className="font-bold text-[#222222]">
                          {matchData.oversLeftText}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                

                {(matchData.m.playerOfMatch || matchData.autoPotm) && (
                  <div className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 px-3.5 py-2.5 shadow-sm">
                    <div className="flex items-center gap-2.5">
                      {(() => {
                        const pName = (matchData.m.playerOfMatch || matchData.autoPotm?.name || "").trim().toLowerCase();
                        const photoUrl = matchData.m.playerOfMatchPhoto || playerPhotos[pName];
                        return photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={matchData.m.playerOfMatch || matchData.autoPotm?.name || "Player"}
                            className="h-11 w-11 shrink-0 rounded-full border-2 border-amber-400 object-cover shadow-sm"
                          />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-xl">
                            🏆
                          </span>
                        );
                      })()}
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
                          {matchData.m.status === "Completed" || matchData.m.playerOfMatch
                            ? "Player of the Match"
                            : "Player of the Match (Live Auto)"}
                        </p>
                        <p className="text-sm font-black text-[#111111]">
                          {matchData.m.playerOfMatch || matchData.autoPotm?.name}
                        </p>
                        {!matchData.m.playerOfMatch && matchData.autoPotm?.summary && (
                          <p className="text-[11px] font-semibold text-amber-800">
                            {matchData.autoPotm.summary}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      POTM
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-y border-gray-200 px-4 py-2.5 text-[12px]">
                  <div className="shrink-0">
                    <span className="text-gray-500">P&apos;SHIP </span>
                    <span className="font-semibold text-[#222222]">
                      {matchData.currentStats.partnershipRuns}(
                      {matchData.currentStats.partnershipBalls})
                    </span>
                  </div>

                  <div className="flex flex-1 items-center justify-center gap-2 min-w-[165px]">
                    <span className="text-[11px] font-semibold text-gray-600">
                      {shortTeamName(matchData.m.teamA)}{" "}
                      <strong className="text-[#222222]">
                        {matchData.teamAProb}%
                      </strong>
                    </span>
                    <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200 max-w-[110px]">
                      <div
                        className="bg-[#e0a82e]"
                        style={{ width: `${matchData.teamAProb}%` }}
                      />
                      <div
                        className="bg-[#1b2b44]"
                        style={{ width: `${matchData.teamBProb}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-gray-600">
                      <strong className="text-[#222222]">
                        {matchData.teamBProb}%
                      </strong>{" "}
                      {shortTeamName(matchData.m.teamB)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("Graphs")}
                    className="shrink-0 text-[12px] font-semibold text-[#1a73e8]"
                  >
                    More
                  </button>
                </div>

                <div className="border-b border-gray-200 px-4 py-3 text-[13px]">
                  <div className="grid grid-cols-[1fr_34px_34px_30px_30px_48px] items-center pb-2 text-[12px] text-gray-500">
                    <span>Batter</span>
                    <span className="text-right">R</span>
                    <span className="text-right">B</span>
                    <span className="text-right">4s</span>
                    <span className="text-right">6s</span>
                    <span className="text-right">SR</span>
                  </div>

                  {matchData.currentStats.liveBatters.length > 0 ? (
                    matchData.currentStats.liveBatters.map(([name, st]) => {
                      const isStriker =
                        name === matchData.currentStats.activeStriker;
                      const sr = st.balls
                        ? ((st.runs * 100) / st.balls).toFixed(2)
                        : "0.00";
                      return (
                        <div
                          key={name}
                          className="grid grid-cols-[1fr_34px_34px_30px_30px_48px] items-center py-1.5"
                        >
                          <span className="truncate pr-2 font-medium text-[#1a73e8]">
                            {name} {isStriker ? "*" : ""}
                          </span>
                          <span className="text-right font-bold text-[#111111]">
                            {st.runs}
                          </span>
                          <span className="text-right text-gray-700">{st.balls}</span>
                          <span className="text-right text-gray-700">{st.fours}</span>
                          <span className="text-right text-gray-700">{st.sixes}</span>
                          <span className="text-right text-gray-700">{sr}</span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="py-1.5 text-xs text-gray-400">
                      Batters abhi crease par update nahi hue hain.
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-[1fr_34px_34px_30px_30px_48px] items-center pb-2 text-[12px] text-gray-500">
                    <span>Bowler</span>
                    <span className="text-right">O</span>
                    <span className="text-right">M</span>
                    <span className="text-right">R</span>
                    <span className="text-right">W</span>
                    <span className="text-right">ECO</span>
                  </div>

                  {matchData.currentStats.liveBowler ? (
                    (() => {
                      const [bName, bStat] = matchData.currentStats.liveBowler;
                      const eco = bStat.balls
                        ? ((bStat.runs * 6) / bStat.balls).toFixed(2)
                        : "0.00";
                      return (
                        <div className="grid grid-cols-[1fr_34px_34px_30px_30px_48px] items-center py-1">
                          <span className="truncate pr-2 font-medium text-[#1a73e8]">
                            {bName} *
                          </span>
                          <span className="text-right text-gray-700">
                            {oversText(bStat.balls)}
                          </span>
                          <span className="text-right text-gray-700">{bStat.maidens}</span>
                          <span className="text-right text-gray-700">{bStat.runs}</span>
                          <span className="text-right font-bold text-[#111111]">
                            {bStat.wickets}
                          </span>
                          <span className="text-right text-gray-700">{eco}</span>
                        </div>
                      );
                    })()
                  ) : (
                    <p className="py-1 text-xs text-gray-400">
                      Bowler stats match shuru hone par dikhenge.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 overflow-x-auto border-b border-gray-200 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("Graphs")}
                    className="flex shrink-0 items-center gap-1.5 rounded-md border border-gray-200 bg-[#f8f9fa] px-3 py-1.5 text-[12px] font-medium text-gray-800 hover:bg-gray-100"
                  >
                    <span>📊</span>
                    <span>Graphs</span>
                  </button>
                  <a
                    href="/points-table"
                    className="flex shrink-0 items-center gap-1.5 rounded-md border border-gray-200 bg-[#f8f9fa] px-3 py-1.5 text-[12px] font-medium text-gray-800 hover:bg-gray-100"
                  >
                    <span>📈</span>
                    <span>Series Stats</span>
                  </a>
                  <a
                    href="/matches"
                    className="flex shrink-0 items-center gap-1.5 rounded-md border border-gray-200 bg-[#f8f9fa] px-3 py-1.5 text-[12px] font-medium text-gray-800 hover:bg-gray-100"
                  >
                    <span>📅</span>
                    <span>Schedule</span>
                  </a>
                </div>

                

                {((matchData.m as any)?.tossText || (matchData.m as any)?.toss) && (
                <div className="mx-4 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] font-semibold text-amber-900">
                  🪙 Toss: {(matchData.m as any)?.tossText || (matchData.m as any)?.toss}
                </div>
              )}
              <div className="divide-y divide-gray-100 px-4 py-2">
                  {[...(matchData.m.customCommentary || [])].reverse().map((c, idx) => (
                    <div key={c.id || idx} className="py-3 text-[13.5px] leading-relaxed text-[#222222]">
                      <span className="mr-1.5 font-bold text-[#111111]">
                        {c.time ? `${c.time} Local Time` : "Update"}
                        {c.tag ? ` (${c.tag})` : ""}:
                      </span>
                      <span>{c.text}</span>
                    </div>
                  ))}
                  {matchData.currentStats.commentary.length > 0 ? (
                    matchData.currentStats.commentary.map((item) => (
                      <div key={item.id} className="py-3 text-[13.5px] leading-relaxed text-[#222222]">
                        <span
                          className={`mr-2 font-bold ${
                            item.isWicket
                              ? "text-[#b91c1c]"
                              : item.isBoundary
                                ? "text-[#009270]"
                                : "text-[#111111]"
                          }`}
                        >
                          {item.overTag}
                        </span>
                        <span>{item.text}</span>
                      </div>
                    ))
                  ) : (
                    <div className="py-6 text-center text-xs text-gray-500">
                      Ball-by-ball commentary yahan live update hogi.
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "Scorecard" && (
              <div className="px-0 pb-4">
                {(matchData?.m as any)?.result?<p className="px-3 pt-2.5 text-[13px] font-medium text-[#1b74d8]">{String((matchData?.m as any).result)}</p>:null}<div className="mb-2.5 flex flex-wrap gap-2 px-3 pt-2">
                  {[1, 2].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setScorecardInnings(num)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                        scorecardInnings === num
                          ? "bg-[#009270] text-white"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {`${scS(scT(matchData,num))} (${num===1?"1st":"2nd"} Inn)`}
                    </button>
                  ))}
                </div>

                {(()=>{const n=scorecardInnings,d=matchData,same=Number(d.innings||1)===n,sv=n===1?d.firstInnings:d.secondInnings,useCur=same&&(!sv||String((d.m as any)?.status||"")!=="Completed");const sc:any=useCur?d:(sv||(same?d:null));return(<div className="flex items-center justify-between bg-[#009270] px-3 py-2 text-[13px] font-bold text-white"><span>{scT(d,n)}</span><span>{Number(sc?.runs??0)}-{Number(sc?.wickets??0)} ({oversText(Number(sc?.balls??0))} Ov)</span></div>);})()}
          <div className="mb-4 overflow-hidden border-y border-gray-200 bg-white">
                  <table className="w-full table-fixed border-collapse text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        <th className="w-[38%] pl-2 pr-1 text-left py-2 text-xs font-medium text-gray-600">Batter</th>
                        <th className="w-[11%] px-1 text-right py-2 text-xs font-medium text-gray-600">R</th>
                        <th className="w-[11%] px-1 text-right py-2 text-xs font-medium text-gray-600">B</th>
                        <th className="w-[10%] px-1 text-right py-2 text-xs font-medium text-gray-600">4s</th>
                        <th className="w-[10%] px-1 text-right py-2 text-xs font-medium text-gray-600">6s</th>
                        <th className="w-[20%] pl-1 pr-2 text-right py-2 text-xs font-medium text-gray-600">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {matchData.selectedScorecardStats.battingRows.length > 0 ? (
                        matchData.selectedScorecardStats.battingRows.map(([name, st]) => (
                          <tr key={name}>
                            <td className="px-1 py-2 text-xs tabular-nums">
                              <span className="font-semibold text-[#1a73e8]">{name}</span>
                              <span className="block text-[11px] text-gray-500">
                                {st.dismissal}
                              </span>
                            </td>
                            <td className="px-1 py-2 text-xs tabular-nums text-right font-bold">{st.runs}</td>
                            <td className="px-1 py-2 text-xs tabular-nums text-right">{st.balls}</td>
                            <td className="px-1 py-2 text-xs tabular-nums text-right">{st.fours}</td>
                            <td className="px-1 py-2 text-xs tabular-nums text-right">{st.sixes}</td>
                            <td className="px-1 py-2 text-xs tabular-nums text-right">
                              {st.balls ? ((st.runs * 100) / st.balls).toFixed(1) : "0.0"}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-4 text-center text-gray-400">
                            Is innings ka batting data abhi available nahi hai.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <ScorecardExtras />
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                  Bowling
                </h3>
                <div className="mb-5 overflow-x-auto rounded-lg border border-gray-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        <th className="p-2.5">Bowler</th>
                        <th className="p-2.5 text-right">O</th>
                        <th className="p-2.5 text-right">M</th>
                        <th className="p-2.5 text-right">R</th>
                        <th className="p-2.5 text-right">W</th>
                        <th className="p-2.5 text-right">ECO</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {matchData.selectedScorecardStats.bowlingRows.length > 0 ? (
                        matchData.selectedScorecardStats.bowlingRows.map(([name, st]) => (
                          <tr key={name}>
                            <td className="p-2.5 font-semibold text-[#1a73e8]">{name}</td>
                            <td className="p-2.5 text-right">{oversText(st.balls)}</td>
                            <td className="p-2.5 text-right">{st.maidens}</td>
                            <td className="p-2.5 text-right">{st.runs}</td>
                            <td className="p-2.5 text-right font-bold">{st.wickets}</td>
                            <td className="p-2.5 text-right">
                              {st.balls ? ((st.runs * 6) / st.balls).toFixed(2) : "0.00"}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-4 text-center text-gray-400">
                            Is innings ka bowling data abhi available nahi hai.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {matchData.selectedScorecardStats.fallOfWickets.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                      Fall of Wickets
                    </h3>
                    <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 px-3">
                      {matchData.selectedScorecardStats.fallOfWickets.map((fow, idx) => (
                        <div key={`${fow.player}-${idx}`} className="flex justify-between py-2 text-xs">
                          <span className="font-medium text-gray-800">
                            {idx + 1}. {fow.player}{" "}
                            <span className="text-gray-400">({fow.type})</span>
                          </span>
                          <span className="font-bold text-gray-900">
                            {fow.score}/{idx + 1}{" "}
                            <span className="font-normal text-gray-500">({fow.over} ov)</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "Info" && (
              <div className="divide-y divide-gray-100 px-4 py-2 text-sm">
                <div className="flex justify-between py-3">
                  <span className="text-gray-500">Match</span>
                  <span className="font-semibold text-right">
                    {matchData.m.teamA} vs {matchData.m.teamB}
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-gray-500">Tournament</span>
                  <span className="font-semibold text-right">
                    {matchData.m.tournament || "Friendly Match"}
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-gray-500">Date</span>
                  <span className="font-semibold text-right">
                    {matchData.m.matchDate || "Schedule TBA"}
                  </span>
                </div>
                <div className="flex justify-between py-3">
                        <span className="text-gray-500">Venue</span>
                  <span className="font-semibold text-right">
                    {matchData.m.venue || "Bedauli, Kapilvastu, Nepal"}
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-gray-500">Format</span>
                  <span className="font-semibold text-right">
                    {matchData.m.overs || "-"} Overs Match
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-gray-500">Status</span>
                  <span className="font-bold text-[#009270]">
                    {matchData.m.status || "Upcoming"}
                  </span>
                </div>
                {matchData.m.playerOfMatch && (
                  <div className="flex justify-between py-3">
                    <span className="text-gray-500">Player of the Match</span>
                    <span className="font-bold text-right text-amber-700">
                      🏆 {matchData.m.playerOfMatch}
                    </span>
                  </div>
                )}
                {matchData.m.result && (
                  <div className="flex justify-between py-3">
                    <span className="text-gray-500">Result</span>
                    <span className="font-bold text-right text-gray-900">
                      {matchData.m.result}
                    </span>
                  </div>
                )}
              </div>
            )}

            {activeTab === "Squads" && (() => {
  const mm = (matchData.m || {}) as Record<string, any>;
  const tA = String(mm.teamA || matchData.batting || "Team A");
  const tB = String(mm.teamB || matchData.bowling || "Team B");
  const low = (v: unknown) => String(v || "").trim().toLowerCase();
  const arr = (...vs: unknown[]) => vs.find((v) => Array.isArray(v) && v.length > 0) as any[] | undefined;
  const sq = (mm.squads && typeof mm.squads === "object" ? mm.squads : {}) as Record<string, any>;
  const br = matchData.currentStats.battingRows.map(([n]) => n);
  const bw = matchData.currentStats.bowlingRows.map(([n]) => n);
  const pA = arr(mm.teamAPlayers, mm.teamASquad, mm.team1Players, mm.playingXIA, mm.squadA, sq[tA], sq.teamA, sq.A) || (low(matchData.batting) === low(tA) ? br : bw);
  const pB = arr(mm.teamBPlayers, mm.teamBSquad, mm.team2Players, mm.playingXIB, mm.squadB, sq[tB], sq.teamB, sq.B) || (low(matchData.batting) === low(tB) ? br : bw);
  return <CricbuzzSquadsView teamAName={tA} teamBName={tB} teamAShort={mm.teamAShort || mm.shortA || undefined} teamBShort={mm.teamBShort || mm.shortB || undefined} teamALogo={mm.teamALogo || mm.logoA || undefined} teamBLogo={mm.teamBLogo || mm.logoB || undefined} teamAPlayers={pA} teamBPlayers={pB} />;
})()}

            {activeTab === "Overs" && (
              <div className="divide-y divide-gray-100 px-4 py-2">
                {matchData.currentStats.overSummaries.length > 0 ? (
                  [...matchData.currentStats.overSummaries]
                    .reverse()
                    .map((ov) => (
                      <div key={ov.overNumber} className="py-3">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-bold text-gray-900">
                            Over {ov.overNumber}{" "}
                            <span className="font-normal text-gray-500">({ov.bowler})</span>
                          </span>
                          <span className="font-bold text-[#009270]">
                            {ov.runs} runs {ov.wickets > 0 ? `· ${ov.wickets}W` : ""}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ov.balls.map((b, i) => (
                            <span
                              key={i}
                              className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                                b === "W"
                                  ? "bg-red-600 text-white"
                                  : b === "4" || b === "6"
                                    ? "bg-[#009270] text-white"
                                    : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                ) : (
                  <p className="py-8 text-center text-xs text-gray-400">
                    Abhi koi over complete nahi hua hai.
                  </p>
                )}
              </div>
            )}

            {activeTab === "Graphs" && (
              <div className="p-4">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                  Runs Per Over (Manhattan)
                </h3>
                {matchData.currentStats.overSummaries.length > 0 ? (
                  <div className="flex h-44 items-end gap-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-3">
                    {matchData.currentStats.overSummaries.map((ov) => {
                      const heightPct = Math.min(100, Math.max(10, ov.runs * 5));
                      return (
                        <div
                          key={ov.overNumber}
                          className="flex h-full min-w-[26px] flex-col items-center justify-end gap-1"
                        >
                          <span className="text-[10px] font-bold text-gray-700">
                            {ov.runs}
                          </span>
                          <div
                            className={`w-5 rounded-t ${
                              ov.wickets > 0 ? "bg-red-500" : "bg-[#009270]"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                          <span className="text-[10px] text-gray-500">
                            {ov.overNumber}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs text-gray-400">
                    Graph dikhane ke liye kam se kam 1 ball score honi chahiye.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-5 py-1.5 text-[11px] font-medium text-gray-600">
          <a href="/" className="flex flex-col items-center justify-center gap-0.5 py-1 hover:text-[#009270]">
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
            </svg>
            <span>Home</span>
          </a>

          <a href="/matches" className="flex flex-col items-center justify-center gap-0.5 py-1 text-[#009270] font-bold">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Matches</span>
          </a>

          <a href="/points-table" className="flex flex-col items-center justify-center gap-0.5 py-1 hover:text-[#009270]">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4m6-16H6v5a6 6 0 0012 0V5z" />
            </svg>
            <span>Series</span>
          </a>

          <a href="/videos" className="flex flex-col items-center justify-center gap-0.5 py-1 hover:text-[#009270]">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Videos</span>
          </a>

          <a href="/news" className="flex flex-col items-center justify-center gap-0.5 py-1 hover:text-[#009270]">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2" />
            </svg>
            <span>News</span>
          </a>
        </div>
      </nav>
    </div>
  );
}
