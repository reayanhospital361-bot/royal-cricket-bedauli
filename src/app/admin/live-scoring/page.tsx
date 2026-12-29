"use client";
import AdminTossPanel from "@/components/AdminTossPanel";


import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import AdminCommentaryBox from "@/components/AdminCommentaryBox";

type BallRecord = {
  id?: number;
  innings?: number;
  over?: string;
  striker?: string;
  nonStriker?: string;
  bowler?: string;
  runs?: number;
  batterRuns?: number;
  extraRuns?: number;
  extraType?: string;
  extrasType?: string;
  wicket?: boolean;
  bowlerWicket?: boolean;
  wicketType?: string;
  fielder?: string;
  outBatter?: string;
  legal?: boolean;
  timestamp?: number;
};

type MatchDoc = {
  id: string;
  teamA: string;
  teamB: string;
  status?: string;
  overs?: number;
  totalOvers?: number;
  innings?: number;
  battingTeam?: string;
  bowlingTeam?: string;
  target?: number;
  result?: string;
  liveScore?: {
    runs?: number;
    wickets?: number;
    balls?: number;
    overs?: string;
    striker?: string;
    nonStriker?: string;
    bowler?: string;
    battingTeam?: string;
    innings?: number;
    target?: number;
  };
  firstInnings?: {
    team?: string;
    runs?: number;
    wickets?: number;
    balls?: number;
    overs?: string;
  };
  scoreHistory?: BallRecord[];
};

const WICKET_TYPES = ["Bowled", "Caught", "LBW", "Run Out", "Stumped", "Hit Wicket"];
const EXTRA_TYPES = ["Wide", "No Ball", "Bye", "Leg Bye"] as const;

function formatOvers(balls: number) {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

function calcInningsTotals(history: BallRecord[], inningsNum: number) {
  const list = history.filter((b) => (b.innings || 1) === inningsNum);
  let runs = 0;
  let wickets = 0;
  let balls = 0;
  for (const b of list) {
    const ballTotal =
      typeof b.runs === "number"
        ? b.runs
        : Number(b.batterRuns || 0) + Number(b.extraRuns || 0);
    runs += ballTotal;
    if (b.wicket) wickets += 1;
    if (b.legal !== false) balls += 1;
  }
  return { runs, wickets, balls };
}

function ballBadgeText(b: BallRecord) {
  const ex = (b.extraType || b.extrasType || "").toLowerCase();
  if (b.wicket) return "W";
  if (ex.includes("wide")) return b.runs && b.runs > 1 ? `WD+${b.runs - 1}` : "WD";
  if (ex.includes("no")) return b.batterRuns ? `NB+${b.batterRuns}` : "NB";
  if (ex.includes("leg")) return `LB${b.extraRuns || b.runs || 0}`;
  if (ex.includes("bye")) return `B${b.extraRuns || b.runs || 0}`;
  return String(b.batterRuns ?? b.runs ?? 0);
}

function ballBadgeClass(b: BallRecord) {
  const ex = (b.extraType || b.extrasType || "").toLowerCase();
  if (b.wicket) return "bg-red-600 text-white border-red-400";
  if (ex.includes("wide") || ex.includes("no")) return "bg-amber-500 text-slate-950 border-amber-300";
  if ((!ex || ex.includes("no")) && (b.batterRuns ?? b.runs) === 6) return "bg-yellow-400 text-slate-950 border-yellow-200";
  if ((!ex || ex.includes("no")) && (b.batterRuns ?? b.runs) === 4) return "bg-blue-600 text-white border-blue-400";
  if ((b.runs ?? 0) === 0) return "bg-slate-700 text-slate-200 border-slate-600";
  return "bg-emerald-600 text-white border-emerald-400";
}

export default function LiveScoringAdminPage() {
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [striker, setStriker] = useState("");
  const [allPlayersList, setAllPlayersList] = useState<string[]>([]);
  const [teamPlayersMap, setTeamPlayersMap] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const allNames = new Set<string>();
    const byTeam: Record<string, Set<string>> = {};
    const add = (teamRaw: any, nameRaw: any) => {
      const n = String(nameRaw || "").trim();
      if (!n) return;
      allNames.add(n);
      const t = String(teamRaw || "").trim().toLowerCase();
      if (t) {
        if (!byTeam[t]) byTeam[t] = new Set<string>();
        byTeam[t].add(n);
      }
    };
    const syncNames = () => {
      setAllPlayersList(Array.from(allNames).sort((a, b) => a.localeCompare(b)));
      const mapObj: Record<string, string[]> = {};
      Object.keys(byTeam).forEach((k) => {
        mapObj[k] = Array.from(byTeam[k]).sort((a, b) => a.localeCompare(b));
      });
      setTeamPlayersMap(mapObj);
    };
    const u1 = onSnapshot(collection(db, "players"), (snap) => {
      snap.docs.forEach((d) => {
        const data = d.data() as Record<string, any>;
        add(data.team || data.teamName || data.club, data.name || data.playerName || data.fullName);
      });
      syncNames();
    });
    const u2 = onSnapshot(collection(db, "teams"), (snap) => {
      snap.docs.forEach((d) => {
        const data = d.data() as Record<string, any>;
        const tName = data.name || data.teamName || "";
        const arr = Array.isArray(data.players) ? data.players : Array.isArray(data.squad) ? data.squad : [];
        arr.forEach((p: any) => {
          add(tName, typeof p === "string" ? p : p?.name || p?.playerName);
        });
      });
      syncNames();
    });
    return () => { u1(); u2(); };
  }, []);
  const [nonStriker, setNonStriker] = useState("");
  const [bowler, setBowler] = useState("");
  const [totalOvers, setTotalOvers] = useState(12);
  const [saving, setSaving] = useState(false);
  const [viewInnings, setViewInnings] = useState<number | null>(null);

  const [activeExtra, setActiveExtra] = useState<(typeof EXTRA_TYPES)[number] | null>(null);
  const [wicketModalOpen, setWicketModalOpen] = useState(false);
  const [wicketType, setWicketType] = useState("Caught");
  const [fielder, setFielder] = useState("");
  const [outWho, setOutWho] = useState<"striker" | "nonStriker">("striker");
  const [wicketRuns, setWicketRuns] = useState(0);
  const [newBatter, setNewBatter] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "publicMatches"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as MatchDoc[];
      setMatches(list);
      if (!selectedId && list.length > 0) {
        const live = list.find((m) => m.status === "Live") || list[0];
        setSelectedId(live.id);
      }
    });
    return () => unsub();
  }, [selectedId]);

  const match = useMemo(
    () => matches.find((m) => m.id === selectedId) || null,
    [matches, selectedId]
  );

  useEffect(() => {
    if (!match) return;
    setTotalOvers(match.totalOvers || match.overs || 12);
    if (match.liveScore?.striker) setStriker(match.liveScore.striker);
    if (match.liveScore?.nonStriker) setNonStriker(match.liveScore.nonStriker);
    if (match.liveScore?.bowler) setBowler(match.liveScore.bowler);
  }, [match?.id]);

  const currentInnings = match?.innings || match?.liveScore?.innings || 1;
  const lowT = (v?: string) => String(v || "").trim().toLowerCase();
  const battingTeam =
    match?.battingTeam ||
    match?.liveScore?.battingTeam ||
    (currentInnings === 1 ? match?.teamA : match?.teamB) ||
    "Team A";
  const otherTeam =
    lowT(battingTeam) && lowT(battingTeam) === lowT(match?.teamA)
      ? match?.teamB
      : lowT(battingTeam) && lowT(battingTeam) === lowT(match?.teamB)
        ? match?.teamA
        : "";
  const bowlingTeam =
    otherTeam ||
    (lowT(match?.bowlingTeam) !== lowT(battingTeam) ? match?.bowlingTeam : "") ||
    "Team B";

  const getPlayersForTeam = (tName: string) => {
    const key = lowT(tName);
    if (!key) return allPlayersList;
    if (teamPlayersMap[key]?.length) return teamPlayersMap[key];
    const matchedKey = Object.keys(teamPlayersMap).find((k) => {
      const kt = lowT(k);
      return kt.length > 0 && Boolean(teamPlayersMap[k]?.length) && (kt.includes(key) || key.includes(kt));
    });
    return matchedKey ? teamPlayersMap[matchedKey] : allPlayersList;
  };

  const battingPlayersList = getPlayersForTeam(battingTeam);
  const bowlingPlayersList = getPlayersForTeam(bowlingTeam);

  const history = match?.scoreHistory || [];
  const inningsBalls = useMemo(
    () => history.filter((b) => (b.innings || 1) === currentInnings),
    [history, currentInnings]
  );

  const totals = useMemo(
    () => calcInningsTotals(history, currentInnings),
    [history, currentInnings]
  );

  const crr = totals.balls > 0 ? ((totals.runs / totals.balls) * 6).toFixed(2) : "0.00";
  const target = match?.target || match?.liveScore?.target || 0;
  const ballsRemaining = Math.max(0, totalOvers * 6 - totals.balls);
  const runsNeeded = target > 0 ? Math.max(0, target - totals.runs) : 0;
  const rrr =
    currentInnings === 2 && target > 0 && ballsRemaining > 0
      ? ((runsNeeded / ballsRemaining) * 6).toFixed(2)
      : "";

  const lastInningsBall = inningsBalls[inningsBalls.length - 1];
  const isFreeHit = Boolean(
    lastInningsBall &&
      (lastInningsBall.extraType || lastInningsBall.extrasType || "")
        .toLowerCase()
        .includes("no")
  );

  const thisOverBalls = useMemo(() => {
    if (inningsBalls.length === 0) return [];
    let legalCount = 0;
    const oversGroups: BallRecord[][] = [[]];
    for (const b of inningsBalls) {
      oversGroups[oversGroups.length - 1].push(b);
      if (b.legal !== false) {
        legalCount += 1;
        if (legalCount % 6 === 0) oversGroups.push([]);
      }
    }
    const lastGroup = oversGroups[oversGroups.length - 1];
    return lastGroup.length > 0 ? lastGroup : oversGroups[oversGroups.length - 2] || [];
  }, [inningsBalls]);

  const overJustEnded = totals.balls > 0 && totals.balls % 6 === 0 && lastInningsBall?.legal !== false;

  const playerStats = useMemo(() => {
    const batters: Record<string, { r: number; b: number; fours: number; sixes: number }> = {};
    const bowlers: Record<string, { balls: number; r: number; w: number }> = {};

    for (const ball of inningsBalls) {
      const ex = (ball.extraType || ball.extrasType || "").toLowerCase();
      if (ball.striker) {
        if (!batters[ball.striker]) batters[ball.striker] = { r: 0, b: 0, fours: 0, sixes: 0 };
        const br = Number(ball.batterRuns || 0);
        batters[ball.striker].r += br;
        if (!ex.includes("wide")) batters[ball.striker].b += 1;
        if (br === 4) batters[ball.striker].fours += 1;
        if (br === 6) batters[ball.striker].sixes += 1;
      }
      if (ball.bowler) {
        if (!bowlers[ball.bowler]) bowlers[ball.bowler] = { balls: 0, r: 0, w: 0 };
        if (ball.legal !== false) bowlers[ball.bowler].balls += 1;
        if (!ex.includes("bye") && !ex.includes("leg")) {
          bowlers[ball.bowler].r += Number(ball.runs || 0);
        }
        if (ball.bowlerWicket) bowlers[ball.bowler].w += 1;
      }
    }
    return { batters, bowlers };
  }, [inningsBalls]);

  const strikerStat = playerStats.batters[striker] || { r: 0, b: 0, fours: 0, sixes: 0 };
  const nonStrikerStat = playerStats.batters[nonStriker] || { r: 0, b: 0, fours: 0, sixes: 0 };
  const bowlerStat = playerStats.bowlers[bowler] || { balls: 0, r: 0, w: 0 };

  async function recordBall(opts: {
    batterRuns: number;
    extraRuns: number;
    extraType: string;
    legal: boolean;
    wicket?: boolean;
    bowlerWicket?: boolean;
    wicketType?: string;
    fielder?: string;
    outBatter?: string;
    nextStriker?: string;
    nextNonStriker?: string;
  }) {
    if (!match || saving) return false;
    if (viewInnings !== null && viewInnings !== currentInnings) { alert("Abhi View Only mode on hai. Scoring ke liye Back to Live dabayein."); return false; }
    if (totals.wickets >= 10) {
      alert("Innings all out (10 wickets) ho chuki hai.");
      return false;
    }
    if (totalOvers > 0 && totals.balls >= totalOvers * 6) {
      alert("Is innings ke overs poore ho chuke hain.");
      return false;
    }
    if (currentInnings === 2 && target > 0 && totals.runs >= target) {
      alert("Target achieve ho chuka hai. Finish Match dabayein.");
      return false;
    }
    const activeStriker = striker.trim() || "Batter 1";
    const activeNonStriker = nonStriker.trim() || "Batter 2";
    const activeBowler = bowler.trim() || "Bowler";

    setSaving(true);
    try {
      const nextBallsCount = totals.balls + (opts.legal ? 1 : 0);
      const ballRecord: BallRecord = {
        id: Date.now(),
        innings: currentInnings,
        over: formatOvers(nextBallsCount),
        striker: activeStriker,
        nonStriker: activeNonStriker,
        bowler: activeBowler,
        runs: opts.batterRuns + opts.extraRuns,
        batterRuns: opts.batterRuns,
        extraRuns: opts.extraRuns,
        extraType: opts.extraType,
        extrasType: opts.extraType,
        wicket: Boolean(opts.wicket),
        bowlerWicket: Boolean(opts.bowlerWicket),
        wicketType: opts.wicketType || "",
        fielder: opts.fielder || "",
        outBatter: opts.outBatter || "",
        legal: opts.legal,
        timestamp: Date.now(),
      };

      const updatedHistory = [...history, ballRecord];
      const nextTotals = calcInningsTotals(updatedHistory, currentInnings);

      let updatedStriker = opts.nextStriker ?? activeStriker;
      let updatedNonStriker = opts.nextNonStriker ?? activeNonStriker;

      const runsForRotation =
        opts.extraType === "Wide" || opts.extraType === "No Ball"
          ? opts.batterRuns + Math.max(0, opts.extraRuns - 1)
          : opts.batterRuns + opts.extraRuns;

      if (!opts.wicket && runsForRotation % 2 === 1) {
        [updatedStriker, updatedNonStriker] = [updatedNonStriker, updatedStriker];
      }
      if (opts.legal && nextTotals.balls % 6 === 0) {
        [updatedStriker, updatedNonStriker] = [updatedNonStriker, updatedStriker];
      }

      const fi = (match as Record<string, any>).firstInnings;
      const inn: Record<string, any> = { ...((match as Record<string, any>).inningsScores || {}) };
      if (fi?.runs !== undefined) inn["1"] = { ...fi, battingTeam: fi.battingTeam || fi.team };
      inn[String(currentInnings)] = {
        team: battingTeam,
        battingTeam,
        runs: nextTotals.runs,
        wickets: nextTotals.wickets,
        balls: nextTotals.balls,
        overs: formatOvers(nextTotals.balls),
      };
      const curBatSide = battingTeam.trim().toLowerCase() === String(match.teamB || "").trim().toLowerCase() ? "B" : "A";
      await updateDoc(doc(db, "publicMatches", match.id), {
        currentBattingTeam: curBatSide,
        inningsScores: inn,
        ...(currentInnings === 2 ? { secondInnings: inn["2"] } : {}),
        status: "Live",
        innings: currentInnings,
        battingTeam,
        bowlingTeam,
        overs: totalOvers,
        totalOvers,
        scoreHistory: updatedHistory,
        liveScore: {
          runs: nextTotals.runs,
          wickets: nextTotals.wickets,
          balls: nextTotals.balls,
          overs: formatOvers(nextTotals.balls),
          striker: updatedStriker,
          nonStriker: updatedNonStriker,
          bowler: activeBowler,
          battingTeam,
          innings: currentInnings,
          target,
        },
      });
      setStriker(updatedStriker);
      setNonStriker(updatedNonStriker);
      setActiveExtra(null);
      return true;
    } catch (err) {
      console.error(err);
      alert("Ball save nahi ho saki.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function undoLastBall() {
    if (!match || saving || history.length === 0) return;
    if (viewInnings !== null && viewInnings !== currentInnings) { alert("Abhi View Only mode on hai. Undo ke liye Back to Live dabayein."); return; }
    const removedBall = history[history.length - 1];
    if ((removedBall.innings || 1) !== currentInnings) {
      alert("Is innings mein undo karne ke liye koi ball nahi hai.");
      return;
    }
    if (!confirm("Last ball undo karni hai?")) return;
    setSaving(true);
    try {
      const updatedHistory = history.slice(0, -1);
      const nextTotals = calcInningsTotals(updatedHistory, currentInnings);
      const prevStriker = removedBall?.striker || striker;
      const prevNonStriker = removedBall?.nonStriker || nonStriker;
      const prevBowler = removedBall?.bowler || bowler;
      const fi = (match as Record<string, any>).firstInnings;
      const inn: Record<string, any> = { ...((match as Record<string, any>).inningsScores || {}) };
      if (fi?.runs !== undefined) inn["1"] = { ...fi, battingTeam: fi.battingTeam || fi.team };
      inn[String(currentInnings)] = {
        team: battingTeam,
        battingTeam,
        runs: nextTotals.runs,
        wickets: nextTotals.wickets,
        balls: nextTotals.balls,
        overs: formatOvers(nextTotals.balls),
      };
      const curBatSide = battingTeam.trim().toLowerCase() === String(match.teamB || "").trim().toLowerCase() ? "B" : "A";
      await updateDoc(doc(db, "publicMatches", match.id), {
        scoreHistory: updatedHistory,
        currentBattingTeam: curBatSide,
        inningsScores: inn,
        ...(currentInnings === 2 ? { secondInnings: inn["2"] } : {}),
        liveScore: {
          runs: nextTotals.runs,
          wickets: nextTotals.wickets,
          balls: nextTotals.balls,
          overs: formatOvers(nextTotals.balls),
          striker: prevStriker,
          nonStriker: prevNonStriker,
          bowler: prevBowler,
          battingTeam,
          innings: currentInnings,
          target,
        },
      });
      setStriker(prevStriker);
      setNonStriker(prevNonStriker);
      setBowler(prevBowler);
    } catch (err) {
      console.error(err);
      alert("Undo nahi ho saka.");
    } finally {
      setSaving(false);
    }
  }

  function swapStrike() {
    const s = striker;
    setStriker(nonStriker);
    setNonStriker(s);
    if (match) {
      updateDoc(doc(db, "publicMatches", match.id), {
        "liveScore.striker": nonStriker,
        "liveScore.nonStriker": s,
      }).catch(() => {});
    }
  }

  async function handleExtraSubmit(extraRunValue: number) {
    if (!activeExtra) return;
    if (activeExtra === "Wide") {
      await recordBall({ batterRuns: 0, extraRuns: 1 + extraRunValue, extraType: "Wide", legal: false });
    } else if (activeExtra === "No Ball") {
      await recordBall({ batterRuns: extraRunValue, extraRuns: 1, extraType: "No Ball", legal: false });
    } else if (activeExtra === "Bye") {
      await recordBall({ batterRuns: 0, extraRuns: extraRunValue, extraType: "Bye", legal: true });
    } else if (activeExtra === "Leg Bye") {
      await recordBall({ batterRuns: 0, extraRuns: extraRunValue, extraType: "Leg Bye", legal: true });
    }
  }

  async function handleWicketConfirm(e: React.FormEvent) {
    e.preventDefault();
    const activeS = striker.trim() || "Batter 1";
    const activeNS = nonStriker.trim() || "Batter 2";
    const outName = outWho === "striker" ? activeS : activeNS;
    const isAllOut = totals.wickets + 1 >= 10;
    const incoming = isAllOut ? "" : (newBatter.trim() || "New Batter");
    const nonBowlerWkts = [
      "Run Out",
      "Retired Hurt",
      "Retired Out",
      "Timed Out",
      "Obstructing the Field",
      "Handled the Ball",
    ];
    const isBowlerWkt = !nonBowlerWkts.includes(wicketType);
    let nextS = outWho === "striker" ? incoming : activeS;
    let nextNS = outWho === "nonStriker" ? incoming : activeNS;
    if (!isAllOut && wicketType === "Run Out" && wicketRuns % 2 === 1) {
      [nextS, nextNS] = [nextNS, nextS];
    }
    const ok = await recordBall({
      batterRuns: wicketType === "Run Out" ? wicketRuns : 0,
      extraRuns: 0,
      extraType: "",
      legal: true,
      wicket: true,
      bowlerWicket: isBowlerWkt,
      wicketType,
      fielder: fielder.trim(),
      outBatter: outName,
      nextStriker: nextS,
      nextNonStriker: nextNS,
    });
    if (!ok) return;
    setWicketModalOpen(false);
    setFielder("");
    setNewBatter("");
    setWicketRuns(0);
    setOutWho("striker");
  }

  async function startSecondInnings() {
    if (!match) return;
    if (!confirm("1st Innings khatam karke 2nd Innings start karni hai?")) return;
    const newTarget = totals.runs + 1;
    const nextBat = bowlingTeam;
    const nextBowl = battingTeam;
    setSaving(true);
    try {
      await updateDoc(doc(db, "publicMatches", match.id), {
        innings: 2,
        currentBattingTeam: nextBat.trim().toLowerCase() === String(match.teamB || "").trim().toLowerCase() ? "B" : "A",
        inningsScores: {
          ...((match as Record<string, any>).inningsScores || {}),
          "1": {
            team: battingTeam,
            battingTeam,
            runs: totals.runs,
            wickets: totals.wickets,
            balls: totals.balls,
            overs: formatOvers(totals.balls),
          },
        },
        battingTeam: nextBat,
        bowlingTeam: nextBowl,
        target: newTarget,
        firstInnings: {
          team: battingTeam,
          runs: totals.runs,
          wickets: totals.wickets,
          balls: totals.balls,
          overs: formatOvers(totals.balls),
        },
                liveScore: {
          runs: 0,
          wickets: 0,
          balls: 0,
          overs: "0.0",
          striker: "",
          nonStriker: "",
          bowler: "",
          battingTeam: nextBat,
          innings: 2,
          target: newTarget,
        },
      });
      setStriker("");
      setNonStriker("");
      setBowler("");
      setViewInnings(null);
    } finally {
      setSaving(false);
    }
  }

  async function finishMatch() {
    if (!match) return;
    let defaultRes = "";
    if (currentInnings === 2 && target > 0) {
      if (totals.runs >= target) {
        defaultRes = `${battingTeam} won by ${Math.max(1, 10 - totals.wickets)} wickets`;
      } else if (totals.runs === target - 1) {
        defaultRes = "Match Tied";
      } else {
        defaultRes = `${bowlingTeam} won by ${target - 1 - totals.runs} runs`;
      }
    }
    const resText = prompt("Match Result likhein:", match.result || defaultRes);
    if (resText === null) return;
    setSaving(true);
    try {
      const fi=(match as any).firstInnings;const inn={...((match as any).inningsScores||{})};if(fi?.runs!==undefined)inn["1"]={...fi,battingTeam:fi.battingTeam||fi.team};inn[String(currentInnings)]={team:battingTeam,battingTeam,runs:totals.runs,wickets:totals.wickets,balls:totals.balls,overs:formatOvers(totals.balls)};await updateDoc(doc(db,"publicMatches",match.id),{status:"Completed",result:resText.trim(),inningsScores:inn,...(currentInnings===2?{secondInnings:inn["2"]}:{})} as any);
    } finally {
      setSaving(false);
    }
  }

  async function updateMatchMeta(patch: Partial<MatchDoc>) {
    if (!match) return;
    await updateDoc(doc(db, "publicMatches", match.id), patch);
  }

  return (
    <main className="min-h-screen bg-slate-950 pb-14 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">
              ROYAL CRICKET BEDAULI
            </p>
            <h1 className="text-base font-black tracking-tight text-white">
              ⚡ Advanced Live Scoring Board
            </h1>
          </div>
          <a
            href="/live-score"
            target="_blank"
            className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-yellow-300"
          >
            Live View ↗
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-3 shadow">
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white sm:col-span-2"
            >
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.teamA} vs {m.teamB} ({m.status || "Upcoming"})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                value={match?.status || "Live"}
                onChange={(e) => updateMatchMeta({ status: e.target.value })}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs font-bold text-emerald-400"
              >
                <option value="Live">🔴 Live</option>
                <option value="Upcoming">🕒 Upcoming</option>
                <option value="Completed">✅ Completed</option>
              </select>

            </div>
          </div>

          {match && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <div className="flex items-center gap-1.5">
                {(() => {
                  const curHasBalls = history.some((b) => (b.innings || 1) === currentInnings);
                  const setBatTeam = (nextBat: string, nextBowl: string, side: "A" | "B") => {
                    if (lowT(battingTeam) === lowT(nextBat)) return;
                    if (
                      curHasBalls &&
                      !confirm(
                        `Is Innings ${currentInnings} mein pehle se balls save hain. Sirf score dekhne ke liye team label na badlein — dono innings ke scores side wale pill mein dikhte hain. Phir bhi Batting team "${nextBat}" karni hai?`
                      )
                    ) {
                      return;
                    }
                    updateMatchMeta({
                      battingTeam: nextBat,
                      bowlingTeam: nextBowl,
                      currentBattingTeam: side,
                      ...(match.liveScore ? { liveScore: { ...match.liveScore, battingTeam: nextBat } } : {}),
                    } as any);
                  };
                  return (
                    <>
                      <span className="text-slate-400">Batting:</span>
                      <button
                        type="button"
                        onClick={() => setBatTeam(match.teamA, match.teamB, "A")}
                        className={`rounded-lg px-2.5 py-1 font-bold ${lowT(battingTeam) === lowT(match.teamA) ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}
                      >
                        {match.teamA}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBatTeam(match.teamB, match.teamA, "B")}
                        className={`rounded-lg px-2.5 py-1 font-bold ${lowT(battingTeam) === lowT(match.teamB) ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}
                      >
                        {match.teamB}
                      </button>
                    </>
                  );
                })()}
              </div>
              {(() => {
                  const i1Tot = calcInningsTotals(history, 1);
                  const i2Tot = calcInningsTotals(history, 2);
                  const fiAny = (match as Record<string, any>).firstInnings;
                  const siAny = (match as Record<string, any>).secondInnings;
                  const sc1 =
                    i1Tot.balls > 0 || i1Tot.runs > 0 || i1Tot.wickets > 0 || !fiAny
                      ? i1Tot
                      : { runs: Number(fiAny.runs || 0), wickets: Number(fiAny.wickets || 0), balls: Number(fiAny.balls || 0) };
                  const sc2 =
                    i2Tot.balls > 0 || i2Tot.runs > 0 || i2Tot.wickets > 0 || !siAny
                      ? i2Tot
                      : { runs: Number(siAny.runs || 0), wickets: Number(siAny.wickets || 0), balls: Number(siAny.balls || 0) };
                  const t1 = fiAny?.team || fiAny?.battingTeam || (currentInnings === 1 ? battingTeam : bowlingTeam);
                  const other1 = lowT(t1) === lowT(match.teamA) ? match.teamB : match.teamA;
                  const t2 = siAny?.team || siAny?.battingTeam || other1;
                  const has2 = currentInnings === 2 || i2Tot.balls > 0 || i2Tot.runs > 0 || i2Tot.wickets > 0 || Boolean(siAny);
                  const activeInn = viewInnings === 2 && has2 ? 2 : viewInnings === 1 ? 1 : currentInnings;
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewInnings(currentInnings === 1 ? null : 1)}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 font-bold transition ${activeInn === 1 ? "bg-blue-600 text-white ring-2 ring-white/70" : "bg-blue-900/50 text-blue-200 hover:bg-blue-800/70"}`}
                      >
                        1st: {t1} {sc1.runs}-{sc1.wickets} ({formatOvers(sc1.balls)}){currentInnings === 1 ? " · LIVE" : ""}
                      </button>
                      {has2 && (
                        <button
                          type="button"
                          onClick={() => setViewInnings(currentInnings === 2 ? null : 2)}
                          className={`cursor-pointer rounded-full px-2.5 py-0.5 font-bold transition ${activeInn === 2 ? "bg-emerald-600 text-white ring-2 ring-white/70" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}
                        >
                          2nd: {t2} {sc2.runs}-{sc2.wickets} ({formatOvers(sc2.balls)}){currentInnings === 2 ? " · LIVE" : ""}
                        </button>
                      )}
                    </div>
                  );
                })()}
            </div>
          )}
        </section>

        {match && (() => {
        if (!match) return null;
        const fiV = (match as Record<string, any>).firstInnings;
        const siV = (match as Record<string, any>).secondInnings;
        const i2T = calcInningsTotals(history, 2);
        const has2V = currentInnings === 2 || i2T.balls > 0 || i2T.runs > 0 || i2T.wickets > 0 || Boolean(siV);
        const shownInn = viewInnings === 2 && has2V ? 2 : viewInnings === 1 ? 1 : currentInnings;
        const isViewOnly = shownInn !== currentInnings;
        const iT = calcInningsTotals(history, shownInn);
        const fbV = shownInn === 1 ? fiV : siV;
        const shownTotals =
          iT.balls > 0 || iT.runs > 0 || iT.wickets > 0 || !fbV
            ? iT
            : { runs: Number(fbV.runs || 0), wickets: Number(fbV.wickets || 0), balls: Number(fbV.balls || 0) };
        const t1V = fiV?.team || fiV?.battingTeam || (currentInnings === 1 ? battingTeam : bowlingTeam);
        const other1V = lowT(t1V) === lowT(match.teamA) ? match.teamB : match.teamA;
        const shownTeam = shownInn === 1 ? t1V : (siV?.team || siV?.battingTeam || other1V);
        const shownCrr = shownTotals.balls > 0 ? ((shownTotals.runs / shownTotals.balls) * 6).toFixed(2) : "0.00";
        let shownOverBalls = thisOverBalls;
        if (isViewOnly) {
          const vBalls = history.filter((b) => (b.innings || 1) === shownInn);
          const grp: BallRecord[][] = [[]];
          let lc = 0;
          for (const b of vBalls) {
            grp[grp.length - 1].push(b);
            if (b.legal !== false) {
              lc += 1;
              if (lc % 6 === 0) grp.push([]);
            }
          }
          shownOverBalls = grp[grp.length - 1] || [];
          if (shownOverBalls.length === 0 && grp.length > 1) {
            shownOverBalls = grp[grp.length - 2] || [];
          }
        }
        return (
          <section className={`rounded-2xl border ${isViewOnly ? "border-amber-400/60" : "border-emerald-500/30"} bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 p-4 shadow-xl`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  {shownTeam} · {isViewOnly ? (shownInn === 1 ? "1st Innings (View Only)" : "2nd Innings (View Only)") : "Batting"}{isViewOnly && (<button type="button" onClick={() => setViewInnings(null)} className="ml-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold normal-case text-slate-950">Back to Live</button>)}
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="text-4xl font-black tracking-tight text-white">
                    {shownTotals.runs}/{shownTotals.wickets}
                  </span>
                  <span className="text-lg font-bold text-slate-300">
                    ({formatOvers(shownTotals.balls)} / {totalOvers} ov)
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end text-right text-xs">
                <span className="font-bold text-slate-300">
                  CRR: <strong className="text-yellow-300">{shownCrr}</strong>
                </span>
                {shownInn === 2 && target > 0 && (
                  <>
                    <span className="mt-0.5 font-bold text-emerald-300">
                      Target: {target} (Need {runsNeeded} in {ballsRemaining}b)
                    </span>
                    {rrr && <span className="font-bold text-amber-300">RRR: {rrr}</span>}
                  </>
                )}
              </div>
            </div>

            {isFreeHit && (
              <div className="mt-3 rounded-lg bg-amber-400 px-3 py-1.5 text-center text-xs font-black uppercase tracking-wider text-slate-950 animate-pulse">
                🔥 FREE HIT DELIVERY 🔥
              </div>
            )}

            {overJustEnded && (
              <div className="mt-3 rounded-lg border border-blue-400/40 bg-blue-900/40 px-3 py-1.5 text-center text-xs font-bold text-blue-200">
                ✅ Over Complete! Naya Bowler select / enter karein.
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3">
              <span className="mr-1 text-[11px] font-bold uppercase text-slate-400">{isViewOnly ? "Last Over" : "This Over"}:</span>
              {shownOverBalls.length === 0 ? (
                <span className="text-xs text-slate-500">{isViewOnly ? "Is innings ka ball data nahi hai." : "Waiting for first ball..."}</span>
              ) : (
                shownOverBalls.map((b, idx) => (
                  <span
                    key={b.id || idx}
                    className={`flex h-7 min-w-[28px] items-center justify-center rounded-full border px-1.5 text-[11px] font-black ${ballBadgeClass(b)}`}
                  >
                    {ballBadgeText(b)}
                  </span>
                ))
              )}
            </div>
          </section>
        );
      })()}

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 shadow">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-emerald-400">🏏 Crease & Bowler</h2>
            <button
              type="button"
              onClick={swapStrike}
              className="rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1 text-xs font-bold text-emerald-300 hover:bg-emerald-900"
            >
              ⇄ Swap Strike
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/50 bg-slate-950 p-2.5">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-extrabold text-emerald-400">● STRIKER *</span>
                <span className="font-bold text-yellow-300">{strikerStat.r} ({strikerStat.b})</span>
              </div>
              <select
                  value={battingPlayersList.includes(striker) ? striker : ""}
                  onChange={(e) => { if (e.target.value) setStriker(e.target.value); }}
                  className="mb-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-emerald-300"
                >
                  <option value="">-- Auto Select Striker --</option>
                  {battingPlayersList.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-2.5">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-400">NON-STRIKER</span>
                <span className="font-bold text-slate-300">{nonStrikerStat.r} ({nonStrikerStat.b})</span>
              </div>
              <select
                  value={battingPlayersList.includes(nonStriker) ? nonStriker : ""}
                  onChange={(e) => { if (e.target.value) setNonStriker(e.target.value); }}
                  className="mb-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-emerald-300"
                >
                  <option value="">-- Auto Select Non-Striker --</option>
                  {battingPlayersList.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
            </div>

            <div className="rounded-xl border border-blue-500/40 bg-slate-950 p-2.5">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-extrabold text-blue-400">⚾ BOWLER</span>
                <span className="font-bold text-blue-200">{formatOvers(bowlerStat.balls)}-{bowlerStat.r}-{bowlerStat.w}</span>
              </div>
              <select
                  value={bowlingPlayersList.includes(bowler) ? bowler : ""}
                  onChange={(e) => { if (e.target.value) setBowler(e.target.value); }}
                  className="mb-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-emerald-300"
                >
                  <option value="">-- Auto Select Bowler --</option>
                  {bowlingPlayersList.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow">
          <p className="mb-2.5 text-[11px] font-black uppercase tracking-wider text-slate-400">Runs (One-Tap)</p>
          <div className="grid grid-cols-6 gap-2">
            {[0, 1, 2, 3, 4, 6].map((r) => (
              <button
                key={r}
                type="button"
                disabled={saving || !match}
                onClick={() => recordBall({ batterRuns: r, extraRuns: 0, extraType: "", legal: true })}
                className={`flex h-14 items-center justify-center rounded-xl text-xl font-black shadow active:scale-95 disabled:opacity-50 ${
                  r === 6
                    ? "bg-yellow-400 text-slate-950 hover:bg-yellow-300"
                    : r === 4
                    ? "bg-blue-600 text-white hover:bg-blue-500"
                    : r === 0
                    ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                    : "bg-emerald-600 text-white hover:bg-emerald-500"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <p className="mb-2 mt-4 text-[11px] font-black uppercase tracking-wider text-slate-400">Extras & Wicket</p>
          <div className="grid grid-cols-5 gap-2">
            {EXTRA_TYPES.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={saving || !match}
                onClick={() => setActiveExtra(activeExtra === ex ? null : ex)}
                className={`h-12 rounded-xl border text-xs font-black active:scale-95 ${
                  activeExtra === ex
                    ? "border-amber-300 bg-amber-400 text-slate-950"
                    : "border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700"
                }`}
              >
                {ex === "Wide" ? "WD" : ex === "No Ball" ? "NB" : ex === "Leg Bye" ? "LB" : "BYE"}
              </button>
            ))}

            <button
              type="button"
              disabled={saving || !match}
              onClick={() => setWicketModalOpen(true)}
              className="h-12 rounded-xl bg-red-600 text-xs font-black text-white shadow hover:bg-red-500 active:scale-95 disabled:opacity-50"
            >
              OUT ☝️
            </button>
          </div>

          {activeExtra && (
            <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-950/30 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-300">{activeExtra} — Kitne extra/bat runs bane?</span>
                <button type="button" onClick={() => setActiveExtra(null)} className="text-xs font-bold text-slate-400 hover:text-white">
                  Cancel ✕
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {(activeExtra === "Bye" || activeExtra === "Leg Bye" ? [1, 2, 3, 4] : [0, 1, 2, 3, 4, 6]).map((er) => (
                  <button
                    key={er}
                    type="button"
                    disabled={saving}
                    onClick={() => handleExtraSubmit(er)}
                    className="rounded-lg bg-amber-400 py-2 text-xs font-black text-slate-950 hover:bg-amber-300"
                  >
                    {activeExtra === "Wide" ? `WD+${er}` : activeExtra === "No Ball" ? `NB+${er}` : `${activeExtra} ${er}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3">
            <button
              type="button"
              disabled={saving || history.length === 0}
              onClick={undoLastBall}
              className="rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            >
              ↩ Undo Ball
            </button>
            <button
              type="button"
              disabled={saving || !match || currentInnings === 2}
              onClick={startSecondInnings}
              className="rounded-xl border border-blue-500/40 bg-blue-950/70 py-2.5 text-xs font-bold text-blue-200 hover:bg-blue-900 disabled:opacity-40"
            >
              🔁 End Innings
            </button>
            <button
              type="button"
              disabled={saving || !match}
              onClick={finishMatch}
              className="rounded-xl border border-yellow-500/40 bg-yellow-500/20 py-2.5 text-xs font-bold text-yellow-300 hover:bg-yellow-500/30 disabled:opacity-40"
            >
              🏁 Finish Match
            </button>
          </div>
        </section>

        {wicketModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <form
              onSubmit={handleWicketConfirm}
              className="w-full max-w-md space-y-3 rounded-2xl border border-red-500/40 bg-slate-900 p-4 text-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-base font-black text-red-400">☝️ Wicket Details</h3>
                <button type="button" onClick={() => setWicketModalOpen(false)} className="text-sm font-bold text-slate-400">✕</button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-400">Dismissal Type</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {WICKET_TYPES.map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => setWicketType(wt)}
                      className={`rounded-lg py-2 text-xs font-bold ${wicketType === wt ? "bg-red-600 text-white" : "bg-slate-800 text-slate-300"}`}
                    >
                      {wt}
                    </button>
                  ))}
                </div>
              </div>

              {wicketType === "Run Out" && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-400">Who is Out?</label>
                    <select
                      value={outWho}
                      onChange={(e) => setOutWho(e.target.value as "striker" | "nonStriker")}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs font-bold"
                    >
                      <option value="striker">Striker ({striker || "Batter 1"})</option>
                      <option value="nonStriker">Non-Striker ({nonStriker || "Batter 2"})</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-400">Runs Completed</label>
                    <select
                      value={wicketRuns}
                      onChange={(e) => setWicketRuns(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs font-bold"
                    >
                      <option value={0}>0 runs</option>
                      <option value={1}>1 run</option>
                      <option value={2}>2 runs</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-400">Fielder / Keeper Name (Optional)</label>
                <input
                  type="text"
                  value={fielder}
                  onChange={(e) => setFielder(e.target.value)}
                  placeholder="e.g. Rahmatullah"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-400">New Batter Name</label>
                <input
                  type="text"
                  value={newBatter}
                  onChange={(e) => setNewBatter(e.target.value)}
                  placeholder="Agle batter ka naam..."
                  required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-black text-white hover:bg-red-500 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Confirm Wicket"}
              </button>
            </form>
          </div>
        )}

        <AdminCommentaryBox />
      </div>
      <AdminTossPanel />
    </main>
  );
}
