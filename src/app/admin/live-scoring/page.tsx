"use client";



import AdminCommentaryBox from "@/components/AdminCommentaryBox";
import { checkPlayerMilestones } from "@/lib/player-milestones";import { sendCricketAlert } from "@/lib/cricket-alerts";

import { publishMatch, removePublicMatch } from "@/lib/publicMatches";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  getDocs,
  query,
  orderBy,
  updateDoc,
  doc,
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import { useRouter } from "next/navigation";

type Score = {
  runs: number;
  wickets: number;
  balls: number;
  innings: number;
  inningsComplete?: boolean;
};

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  teamAPlayers: string[];
  teamBPlayers: string[];
  status: string;
  playerOfMatch?: string;
  overs?: number;
  liveScore?: Score;
  livePlayers?: {
    striker: string;
    nonStriker: string;
    bowler: string;
  };
  scoreHistory?: any[];
  currentBattingTeam?: string;
  inningsScores?: Record<string, {
    runs: number;
    wickets: number;
    balls: number;
    innings: number;
    inningsComplete?: boolean;
    battingTeam: string;
  }>;
};

const wicketTypes = [
  "Bowled",
  "Caught",
  "LBW",
  "Stumped",
  "Run Out",
  "Hit Wicket",
  "Obstructing the Field",
  "Hit the Ball Twice",
];

export default function LiveScoringPage() {
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [battingTeam, setBattingTeam] = useState("A");
  const [striker, setStriker] = useState("");
  const [nonStriker, setNonStriker] = useState("");
  const [bowler, setBowler] = useState("");
  const [score, setScore] = useState<Score>({
    runs: 0,
    wickets: 0,
    balls: 0,
    innings: 1,
  });

  const [wicketType, setWicketType] = useState("Bowled");
  const [dismissedPlayer, setDismissedPlayer] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [editOvers, setEditOvers] = useState("10");
  const [showFullScorecard, setShowFullScorecard] = useState(false);
  const [scorecardInnings, setScorecardInnings] = useState(1);
  const [toast, setToast] = useState("");
  const [playerOfMatch, setPlayerOfMatch] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/admin");
        return;
      }

      try {
        const q = query(
          collection(db, "matches"),
          orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(q);
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as Match[];
        setMatches(data);
      } catch (error) {
        console.error(error);
        setMessage("Matches load nahi hue. Firebase Rules check karein.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const selectedMatch = matches.find((m) => m.id === selectedId);

  const battingPlayers = selectedMatch
    ? battingTeam === "A"
      ? selectedMatch.teamAPlayers || []
      : selectedMatch.teamBPlayers || []
    : [];

  const bowlingPlayers = selectedMatch
    ? battingTeam === "A"
      ? selectedMatch.teamBPlayers || []
      : selectedMatch.teamAPlayers || []
    : [];

  const history = selectedMatch?.scoreHistory || [];

  const currentInningsHistory = history.filter(
    (item) => item.innings === score.innings
  );

  const lastWicketIndex = currentInningsHistory
    .map((item, index) => item.wicket ? index : -1)
    .filter((index) => index >= 0)
    .pop() ?? -1;

  const partnershipHistory = currentInningsHistory.slice(lastWicketIndex + 1);

  const currentPartnership = {
    runs: partnershipHistory.reduce(
      (sum, item) => sum + (Number(item.runs) || 0), 0
    ),
    balls: partnershipHistory.filter((item) => item.legal === true).length,
  };

  const dismissedPlayers = history
    .filter((item) => item.innings === score.innings && item.wicket)
    .map((item) => item.dismissedPlayer)
    .filter(Boolean);

  const availableBatters = battingPlayers.filter(
    (player) =>
      !dismissedPlayers.includes(player) &&
      player !== striker &&
      player !== nonStriker
  );

  function selectMatch(id: string) {
    const match = matches.find((item) => item.id === id);
    const restoredScore = match?.liveScore || {
      runs: 0,
      wickets: 0,
      balls: 0,
      innings: 1,
      inningsComplete: false,
    };

    setSelectedId(id);
    setPlayerOfMatch(match?.playerOfMatch || "");
    setBattingTeam(
      match?.currentBattingTeam ||
      (restoredScore.innings === 2 ? "B" : "A")
    );
    setScore(restoredScore);
    setStriker(match?.livePlayers?.striker || "");
    setNonStriker(match?.livePlayers?.nonStriker || "");
    setBowler(match?.livePlayers?.bowler || "");
    setDismissedPlayer("");
    setMessage("");
  }

  async function savePlayerOfMatch() {
    if (!selectedId || !selectedMatch || !playerOfMatch) {
      setMessage("Player select karein.");
      return;
    }

    if (selectedMatch.status !== "Completed") {
      setMessage("Match complete hone ke baad select karein.");
      return;
    }

    setSaving(true);
    try {


      await updateDoc(doc(db, "matches", selectedId), {
        playerOfMatch,
        updatedAt: serverTimestamp(),
      });
      await publishMatch(selectedId);

      setMatches((previous) =>
        previous.map((match) =>
          match.id === selectedId ? { ...match, playerOfMatch } : match
        )
      );
      setMessage("Player of the Match saved successfully!");
    } catch (error) {
      console.error(error);
      setMessage("Player of the Match save nahi hua.");
    } finally {
      setSaving(false);
    }
  }

  async function startSecondInnings() {
    if (!selectedId || !selectedMatch || score.innings !== 1 || !score.inningsComplete) {
      setMessage("Pehle First Innings complete karein.");
      return;
    }

    setSaving(true);
    setMessage("");

    const secondTeam = battingTeam === "A" ? "B" : "A";
    const firstInningsSummary = {
      ...score,
      battingTeam,
    };
    const secondInningsScore: Score = {
      runs: 0,
      wickets: 0,
      balls: 0,
      innings: 2,
      inningsComplete: false,
    };

    try {
      await updateDoc(doc(db, "matches", selectedId), {
        inningsScores: {
          ...(selectedMatch.inningsScores || {}),
          "1": firstInningsSummary,
        },
        liveScore: secondInningsScore,
        currentBattingTeam: secondTeam,
        livePlayers: {
          striker: "",
          nonStriker: "",
          bowler: "",
        },
        status: "Live",
        updatedAt: serverTimestamp(),
      });
      await publishMatch(selectedId);

      setScore(secondInningsScore);
      setBattingTeam(secondTeam);
      setStriker("");
      setNonStriker("");
      setBowler("");
      setDismissedPlayer("");

      setMatches((previous) =>
        previous.map((match) =>
          match.id === selectedId
            ? {
                ...match,
                inningsScores: {
                  ...(match.inningsScores || {}),
                  "1": firstInningsSummary,
                },
                liveScore: secondInningsScore,
                currentBattingTeam: secondTeam,
                livePlayers: {
                  striker: "",
                  nonStriker: "",
                  bowler: "",
                },
              }
            : match
        )
      );

      setMessage("Second Innings shuru! Naye players select karein.");
    } catch (error) {
      console.error(error);
      setMessage("Second Innings start nahi hui. Firebase Rules check karein.");
    } finally {
      setSaving(false);
    }
  }

  async function savePlayers() {
    if (!selectedId || !selectedMatch) {
      setMessage("Pehle match select karein.");
      return;
    }
    if (!striker || !nonStriker || !bowler) {
      setMessage("Striker, Non-Striker aur Bowler select karein.");
      return;
    }
    if (striker === nonStriker) {
      setMessage("Dono batsman alag hone chahiye.");
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "matches", selectedId), {
        livePlayers: { striker, nonStriker, bowler },
        currentBattingTeam: battingTeam,
        updatedAt: serverTimestamp(),
      });
      await publishMatch(selectedId);
      setMessage("Players successfully saved!");
    } catch (error) {
      console.error(error);
      setMessage("Players save nahi hue.");
    } finally {
      setSaving(false);
    }
  }

  async function addDelivery(
    label: string,
    batterRuns: number,
    extraRuns: number,
    legal: boolean,
    extraType = "",
    isWicket = false
  ) {
    if (!selectedId || !selectedMatch) {
      setMessage("Pehle match select karein.");
      return;
    }
    if (!striker || !nonStriker || !bowler) {
      setMessage("Pehle dono batsman aur bowler select karein.");
      return;
    }
    if (saving) return;

    const maxOvers = selectedMatch.overs || 10;
    if (score.inningsComplete || score.balls >= maxOvers * 6) {
      setMessage("Innings complete! Overs limit khatam ho gayi.");
      return;
    }
    if (score.wickets >= 10) {
      setMessage("All out! Innings complete.");
      return;
    }

    if (isWicket && !dismissedPlayer) {
      setMessage("Out hone wale batsman ko select karein.");
      return;
    }
    if (isWicket && !wicketType) {
      setMessage("Wicket type select karein.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const totalRuns = batterRuns + extraRuns;
      const nextBalls = score.balls + (legal ? 1 : 0);
      const nextWickets = score.wickets + (isWicket ? 1 : 0);

      const target = selectedMatch?.inningsScores?.["1"]?.runs;
      const reachedTarget =
        score.innings === 2 &&
        typeof target === "number" &&
        score.runs + totalRuns >= target + 1;

      const nextScore: Score = {
        ...score,
        runs: score.runs + totalRuns,
        wickets: nextWickets,
        balls: nextBalls,
        inningsComplete:
          nextWickets >= 10 ||
          nextBalls >= maxOvers * 6 ||
          reachedTarget,
      };
      const firstInningsSummary = selectedMatch?.inningsScores?.["1"];
      const matchCompleted = score.innings === 2 && nextScore.inningsComplete;
      const firstRuns = firstInningsSummary?.runs ?? 0;
      const firstTeam = firstInningsSummary?.battingTeam || (battingTeam === "A" ? "B" : "A");
      const winnerTeam = !matchCompleted
        ? ""
        : nextScore.runs > firstRuns
          ? battingTeam
          : nextScore.runs < firstRuns
            ? firstTeam
            : "";
      const winnerName = winnerTeam === "A"
        ? selectedMatch?.teamA || "Team A"
        : winnerTeam === "B"
          ? selectedMatch?.teamB || "Team B"
          : "";
      const resultText = !matchCompleted
        ? ""
        : winnerTeam
          ? winnerTeam === battingTeam
            ? `${winnerName} won by ${Math.max(1, 10 - nextScore.wickets)} wickets`
            : `${winnerName} won by ${firstRuns - nextScore.runs} runs`
          : "Match tied";


      let nextStriker = striker;
      let nextNonStriker = nonStriker;

      // Odd completed runs change ends.
      if ((batterRuns + (extraType === "Bye" || extraType === "Leg Bye" ? extraRuns : 0)) % 2 === 1) {
        const old = nextStriker;
        nextStriker = nextNonStriker;
        nextNonStriker = old;
      }

      // Change ends after a completed over.
      if (legal && nextBalls > 0 && nextBalls % 6 === 0) {
        const old = nextStriker;
        nextStriker = nextNonStriker;
        nextNonStriker = old;
      }

      // The dismissed batter's position becomes empty until replacement is selected.
      if (isWicket) {
        if (dismissedPlayer === striker) nextStriker = "";
        if (dismissedPlayer === nonStriker) nextNonStriker = "";
      }

      const bowlerWicket =
        isWicket &&
        !["Run Out", "Obstructing the Field", "Hit the Ball Twice"].includes(wicketType);

      const record = {
        label,
        innings: score.innings,
        battingTeam,
        striker,
        nonStriker,
        bowler,
        batterRuns,
        extraRuns,
        extrasType: extraType,
        runs: totalRuns,
        legal,
        wicket: isWicket,
        wicketType: isWicket ? wicketType : "",
        dismissedPlayer: isWicket ? dismissedPlayer : "",
        bowlerWicket,
        nextStriker,
        nextNonStriker,
        previousScore: { ...score },
        previousPlayers: { striker, nonStriker, bowler },
        previousStatus: selectedMatch.status || "Live",
        recordedAt: new Date().toISOString(),
      };

      const allMatchRecords = [
        ...(selectedMatch.scoreHistory || []),
        record,
      ];

      const playerPerformance: Record<string, { runs: number; wickets: number }> = {};

      allMatchRecords.forEach((item: any) => {
        const batter = item.striker;
        const bowler = item.bowler;

        if (batter) {
          playerPerformance[batter] ||= { runs: 0, wickets: 0 };
          playerPerformance[batter].runs += Number(item.batterRuns) || 0;
        }

        if (bowler && item.bowlerWicket === true) {
          playerPerformance[bowler] ||= { runs: 0, wickets: 0 };
          playerPerformance[bowler].wickets += 1;
        }
      });

      const autoPlayerOfMatch = Object.entries(playerPerformance)
        .map(([name, stats]) => ({
          name,
          points: stats.runs + stats.wickets * 20,
        }))
        .sort((a, b) => b.points - a.points)[0]?.name || "";

      await updateDoc(doc(db, "matches", selectedId), {
        liveScore: nextScore,
        currentBattingTeam: battingTeam,
        livePlayers: {
          striker: nextStriker,
          nonStriker: nextNonStriker,
          bowler,
        },
        scoreHistory: arrayUnion(record),
        updatedAt: serverTimestamp(),
        ...(matchCompleted
          ? {
              inningsScores: {
                ...(selectedMatch?.inningsScores || {}),
                "2": { ...nextScore, battingTeam },
              },
              winnerTeam,
              playerOfMatch: autoPlayerOfMatch,
              winner: winnerName,
              result: resultText,
              status: "Completed",
            }
          : { status: "Live" }),
      });
      await publishMatch(selectedId);

    const inningsHistory = (selectedMatch.scoreHistory || []).filter(
      (item: any) => item.innings === score.innings
    );

    const previousBatterRuns = inningsHistory
      .filter((item: any) => item.striker === striker)
      .reduce((sum: number, item: any) => sum + (Number(item.batterRuns) || 0), 0);

    const previousBowlerWickets = inningsHistory
      .filter((item: any) => item.bowler === bowler && item.bowlerWicket === true)
      .length;

    void checkPlayerMilestones({
      batterName: striker,
      bowlerName: bowler,
      previousRuns: previousBatterRuns,
      currentRuns: previousBatterRuns + batterRuns,
      previousWickets: previousBowlerWickets,
      currentWickets: previousBowlerWickets + (bowlerWicket ? 1 : 0),
      matchName: `${selectedMatch.teamA} vs ${selectedMatch.teamB}`,
    }).catch(console.error);


      setScore(nextScore);
      setMatches((previous) =>
        previous.map((match) =>
          match.id === selectedId
            ? {
                ...match,
                liveScore: nextScore,
                currentBattingTeam: battingTeam,
                livePlayers: {
                  striker: nextStriker,
                  nonStriker: nextNonStriker,
                  bowler,
                },
                scoreHistory: [...(match.scoreHistory || []), record],
                ...(matchCompleted
                  ? {
                      inningsScores: {
                        ...(match.inningsScores || {}),
                        "2": { ...nextScore, battingTeam },
                      },
                      winnerTeam,
                      winner: winnerName,
                      result: resultText,
                      status: "Completed",
                    }
                  : { status: "Live" }),
              }
            : match
        )
      );
      setStriker(nextStriker);
      setNonStriker(nextNonStriker);
      setDismissedPlayer("");

      setMessage(
        matchCompleted
          ? resultText
          : nextScore.inningsComplete
            ? "Innings complete! Score saved."
            : isWicket
              ? "Wicket saved! Ab naya batsman select karein."
              : "Score saved successfully!"
      );
    } catch (error) {
      console.error(error);
      setMessage("Score save nahi hua. Firebase Rules check karein.");
    } finally {
      setSaving(false);
    }
  }


  function showToast(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 2800);
  }

  async function copyWhatsAppScore() {
    if (!selectedMatch) return;

    const battingName = battingTeam === "A"
      ? selectedMatch.teamA
      : selectedMatch.teamB;

    const text = [
      "🏏 ROYAL CRICKET BEDAULI",
      `${selectedMatch.teamA} vs ${selectedMatch.teamB}`,
      `Batting: ${battingName}`,
      `Score: ${score.runs}/${score.wickets}`,
      `Overs: ${Math.floor(score.balls / 6)}.${score.balls % 6}`,
      `Run Rate: ${score.balls ? (score.runs * 6 / score.balls).toFixed(2) : "0.00"}`,
      `Innings: ${score.innings}`,
      score.innings === 2 && selectedMatch.inningsScores?.["1"]
        ? `Target: ${(selectedMatch.inningsScores["1"].runs || 0) + 1}`
        : "",
      "Royal Cricket Bedauli"
    ].filter(Boolean).join("\n");

    try {
      await navigator.clipboard.writeText(text);
      showToast("Score copied! WhatsApp par share karein.");
    } catch {
      setMessage("Clipboard copy nahi hua. Browser permission check karein.");
    }
  }

  async function undoLastDelivery() {
    if (!selectedId || !selectedMatch || saving) return;

    const rows = selectedMatch.scoreHistory || [];
    const last = [...rows].reverse().find(
      (item: any) => item.innings === score.innings
    );

    if (!last) {
      showToast("Undo ke liye delivery available nahi hai.");
      return;
    }

    if (!last.previousScore || !last.previousPlayers) {
      showToast("Ye purani delivery hai. Iska safe Undo backup nahi hai.");
      return;
    }

    const lastIndex = rows.lastIndexOf(last);
    const updatedHistory = rows.filter((_: any, index: number) => index !== lastIndex);
    const restoredScore = last.previousScore as Score;
    const restoredPlayers = last.previousPlayers;

    const updatedInnings = { ...(selectedMatch.inningsScores || {}) };
    if (score.innings === 2) delete updatedInnings["2"];

    setSaving(true);
    try {
      await updateDoc(doc(db, "matches", selectedId), {
        liveScore: restoredScore,
        livePlayers: restoredPlayers,
        scoreHistory: updatedHistory,
        inningsScores: updatedInnings,
        status: last.previousStatus || "Live",
        winner: "",
        winnerTeam: "",
        result: "",
        updatedAt: serverTimestamp(),
      });

      await publishMatch(selectedId);

      setScore(restoredScore);
      setStriker(restoredPlayers.striker || "");
      setNonStriker(restoredPlayers.nonStriker || "");
      setBowler(restoredPlayers.bowler || "");
      setDismissedPlayer("");

      setMatches((previous) => previous.map((match) =>
        match.id === selectedId
          ? {
              ...match,
              liveScore: restoredScore,
              livePlayers: restoredPlayers,
              scoreHistory: updatedHistory,
              inningsScores: updatedInnings,
              status: last.previousStatus || "Live",
              winner: "",
              winnerTeam: "",
              result: "",
            }
          : match
      ));

      showToast("Last delivery Undo ho gayi.");
    } catch (error) {
      console.error(error);
      setMessage("Undo save nahi hua.");
    } finally {
      setSaving(false);
    }
  }

  async function saveMatchSetup() {
    if (!selectedId || !selectedMatch) return;

    const oversValue = Number(editOvers);
    if (!Number.isInteger(oversValue) || oversValue < 1 || oversValue > 50) {
      showToast("Overs 1 se 50 ke beech select karein.");
      return;
    }

    if (score.balls > oversValue * 6) {
      showToast("Naye overs current balls se kam nahi ho sakte.");
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "matches", selectedId), {
        overs: oversValue,
        updatedAt: serverTimestamp(),
      });
      await publishMatch(selectedId);

      setMatches((previous) => previous.map((match) =>
        match.id === selectedId ? { ...match, overs: oversValue } : match
      ));

      setShowSetupModal(false);
      showToast("Match overs update ho gaye.");
    } catch (error) {
      console.error(error);
      setMessage("Match setup update nahi hua.");
    } finally {
      setSaving(false);
    }
  }

  async function resetMatchScore() {
    if (!selectedId || !selectedMatch || saving) return;

    const resetScore: Score = {
      runs: 0,
      wickets: 0,
      balls: 0,
      innings: 1,
      inningsComplete: false,
    };

    const emptyPlayers = {
      striker: "",
      nonStriker: "",
      bowler: "",
    };

    setSaving(true);
    try {
      await updateDoc(doc(db, "matches", selectedId), {
        liveScore: resetScore,
        livePlayers: emptyPlayers,
        currentBattingTeam: "A",
        scoreHistory: [],
        inningsScores: {},
        winner: "",
        winnerTeam: "",
        result: "",
        status: "Upcoming",
        updatedAt: serverTimestamp(),
      });

      await publishMatch(selectedId);

      setScore(resetScore);
      setBattingTeam("A");
      setStriker("");
      setNonStriker("");
      setBowler("");
      setDismissedPlayer("");
      setShowResetModal(false);

      setMatches((previous) => previous.map((match) =>
        match.id === selectedId
          ? {
              ...match,
              liveScore: resetScore,
              livePlayers: emptyPlayers,
              currentBattingTeam: "A",
              scoreHistory: [],
              inningsScores: {},
              winner: "",
              winnerTeam: "",
              result: "",
              status: "Upcoming",
            }
          : match
      ));

      showToast("Match score reset ho gaya.");
    } catch (error) {
      console.error(error);
      setMessage("Match reset nahi hua.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-green-950 p-6 text-white">
        Loading Live Scoring...
      </main>
    );
  }

  const overs = `${Math.floor(score.balls / 6)}.${score.balls % 6}`;
  const target = selectedMatch?.inningsScores?.["1"]?.runs;
  const targetToWin = typeof target === "number" ? target + 1 : null;
  const runRate =
    score.balls > 0
      ? ((score.runs * 6) / score.balls).toFixed(2)
      : "0.00";

  const inningsExtras = history
    .filter((item) => item.innings === score.innings)
    .reduce((sum, item) => sum + (item.extraRuns || 0), 0);

  return (
    <main className="min-h-screen bg-green-950 p-6 text-white">
      <button
        onClick={() => router.push("/admin/dashboard")}
        className="mb-6 rounded-lg bg-[#e6f7ef] px-4 py-2"
      >
        ← Dashboard
      </button>

      <h1 className="mb-2 text-3xl font-black text-[#007a5e]">
        ROYAL CRICKET BEDAULI
      </h1>
      <h2 className="mb-3 text-sm font-bold text-[#007a5e]">Live Cricket Scoring</h2>

      <section className="mx-auto max-w-2xl space-y-4">
        <label className="block">
          Select Match
          <select
            value={selectedId}
            onChange={(e) => selectMatch(e.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 outline-none focus:border-[#009270] focus:ring-2 focus:ring-emerald-100"
          >
            <option value="">Select Match</option>
            {matches.map((match) => (
              <option key={match.id} value={match.id}>
                {match.teamA} vs {match.teamB}
              </option>
            ))}
          </select>
        </label>

        {selectedMatch && (
          <>
            <div className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-800 shadow-[0_8px_28px_rgba(15,35,70,0.09)]">
              <p className="text-center text-sm text-[#009270]">
                {selectedMatch.teamA} vs {selectedMatch.teamB}
              </p>
              <div className="my-3 text-center">
                <div className="text-5xl font-black tracking-tight text-[#102a43]">
                  {score.runs}/{score.wickets}
                </div>
                <p className="mt-2">
                  Overs: {overs} / {selectedMatch.overs || 10} | Run Rate: {runRate}
                </p>
                <p className="text-sm text-slate-500">
                  Innings {score.innings} | Extras: {inningsExtras}
                </p>
                {score.innings === 2 && targetToWin !== null && (
                  <p className="mt-2 text-sm font-bold text-[#009270]">
                    Target: {targetToWin} | Runs needed: {Math.max(0, targetToWin - score.runs)}
                  </p>
                )}
                {score.inningsComplete && (
                  <p className="mt-2 font-bold text-[#009270]">
                    INNINGS COMPLETE
                  </p>
                )}
                {score.inningsComplete && score.innings === 1 && (
                  <button
                    onClick={startSecondInnings}
                    disabled={saving}
                    className="mt-3 w-full rounded-2xl bg-[#ffd43b] p-3.5 font-black text-[#102a43] shadow-sm disabled:opacity-50"
                  >
                    {saving ? "Starting..." : "START 2ND INNINGS"}
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-800 shadow-[0_8px_28px_rgba(15,35,70,0.09)] space-y-4">
              <h3 className="text-lg font-bold text-[#007a5e]">Batting Team</h3>

              <select
                value={battingTeam}
                onChange={(e) => {
                  setBattingTeam(e.target.value);
                  setStriker("");
                  setNonStriker("");
                  setBowler("");
                }}
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 outline-none focus:border-[#009270] focus:ring-2 focus:ring-emerald-100"
              >
                <option value="A">{selectedMatch.teamA}</option>
                <option value="B">{selectedMatch.teamB}</option>
              </select>

              <label className="block">
                Striker
                <select
                  value={striker}
                  onChange={(e) => setStriker(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 outline-none focus:border-[#009270] focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select Striker</option>
                  {battingPlayers
                    .filter((p) => !dismissedPlayers.includes(p) && p !== nonStriker)
                    .map((player) => (
                      <option key={player} value={player}>{player}</option>
                    ))}
                </select>
              </label>

              <label className="block">
                Non-Striker
                <select
                  value={nonStriker}
                  onChange={(e) => setNonStriker(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 outline-none focus:border-[#009270] focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select Non-Striker</option>
                  {battingPlayers
                    .filter((p) => !dismissedPlayers.includes(p) && p !== striker)
                    .map((player) => (
                      <option key={player} value={player}>{player}</option>
                    ))}
                </select>
              </label>

              <label className="block">
                Bowler
                <select
                  value={bowler}
                  onChange={(e) => setBowler(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 outline-none focus:border-[#009270] focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select Bowler</option>
                  {bowlingPlayers.map((player) => (
                    <option key={player} value={player}>{player}</option>
                  ))}
                </select>
              </label>

              <button
                onClick={savePlayers}
                disabled={saving}
                className="w-full rounded-2xl bg-[#ffd43b] p-3.5 font-black text-[#102a43] shadow-sm disabled:opacity-50"
              >
                Save Player Selection
              </button>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-800 shadow-[0_8px_28px_rgba(15,35,70,0.09)]">
              {selectedMatch && (
                <div className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                  <h3 className="mb-3 font-bold text-[#007a5e]">Player of the Match</h3>
                  <select
                    value={playerOfMatch}
                    onChange={(e) => setPlayerOfMatch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900"
                  >
                    <option value="">Select Player</option>
                    {[...(selectedMatch.teamAPlayers || []), ...(selectedMatch.teamBPlayers || [])].map((player) => (
                      <option key={player} value={player}>{player}</option>
                    ))}
                  </select>
                  <button
                    onClick={savePlayerOfMatch}
                    disabled={saving || !playerOfMatch}
                    className="mt-3 w-full rounded-xl bg-[#ffd43b] p-3 font-black text-[#102a43] disabled:opacity-50"
                  >
                    Save Player of the Match
                  </button>
                </div>
              )}

              <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <h3 className="font-bold text-[#007a5e]">Current Partnership</h3>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm text-slate-600">
                    {striker || "Batsman 1"} & {nonStriker || "Batsman 2"}
                  </span>
                  <strong className="text-xl text-slate-900">
                    {currentPartnership.runs} ({currentPartnership.balls})
                  </strong>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Runs (Balls) since the last wicket
                </p>
              </div>

              <h3 className="mb-4 text-xl font-bold text-[#007a5e]">Runs</h3>
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2, 3, 4, 5, 6].map((run) => (
                  <button
                    key={run}
                    onClick={() => addDelivery(run === 0 ? "Dot Ball" : String(run), run, 0, true)}
                    disabled={saving || score.inningsComplete}
                    className="rounded-2xl border border-[#e7b928] bg-[#ffd43b] p-4 text-2xl font-black text-[#102a43] shadow-sm transition active:scale-95 disabled:opacity-50"
                  >
                    {run}
                  </button>
                ))}
              </div>

              <h3 className="mb-3 mt-5 font-bold text-[#007a5e]">Extras</h3>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => addDelivery("Wide +1", 0, 1, false, "Wide")} disabled={saving} className="rounded-lg bg-[#2563eb] p-3 font-bold disabled:opacity-50">Wide +1</button>
                <button onClick={() => addDelivery("No Ball +1", 0, 1, false, "No Ball")} disabled={saving} className="rounded-lg bg-[#2563eb] p-3 font-bold disabled:opacity-50">No Ball +1</button>
                <button onClick={() => addDelivery("Bye +1", 0, 1, true, "Bye")} disabled={saving} className="rounded-lg bg-[#4f46e5] p-3 font-bold disabled:opacity-50">Bye +1</button>
                <button onClick={() => addDelivery("Leg Bye +1", 0, 1, true, "Leg Bye")} disabled={saving} className="rounded-lg bg-[#4f46e5] p-3 font-bold disabled:opacity-50">Leg Bye +1</button>
              </div>

              <h3 className="mb-3 mt-5 font-bold text-[#007a5e]">Wicket</h3>
              <label className="block text-sm">
                Dismissal Type
                <select value={wicketType} onChange={(e) => setWicketType(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 outline-none focus:border-[#009270] focus:ring-2 focus:ring-emerald-100">
                  {wicketTypes.map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>

              <label className="mt-3 block text-sm">
                Out Batsman
                <select value={dismissedPlayer} onChange={(e) => setDismissedPlayer(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 outline-none focus:border-[#009270] focus:ring-2 focus:ring-emerald-100">
                  <option value="">Select Out Batsman</option>
                  {[striker, nonStriker].filter(Boolean).map((player) => (
                    <option key={player} value={player}>{player}</option>
                  ))}
                </select>
              </label>

              <button
                onClick={() => addDelivery(`Wicket - ${wicketType}`, 0, 0, true, "", true)}
                disabled={saving || score.inningsComplete}
                className="mt-3 w-full rounded-xl bg-red-600 p-3.5 font-bold shadow-md disabled:opacity-50"
              >
                CONFIRM WICKET
              </button>

              <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-center text-emerald-800">
                {saving ? "Saving..." : message || "Ready for next ball"}
              </div>

              <p className="mt-3 text-xs text-slate-500">
                Wicket ke baad naya batsman dropdown se select karein. Over complete hone par bowler manually change karein.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-800 shadow-[0_8px_28px_rgba(15,35,70,0.09)]">
              <h3 className="mb-3 font-bold text-[#007a5e]">Ball-by-Ball History</h3>
              <div className="space-y-2">
                {history
                  .filter((item) => item.innings === score.innings)
                  .slice()
                  .reverse()
                  .slice(0, 30)
                  .map((item, index) => (
                    <div key={`${item.recordedAt}-${index}`} className="rounded-lg bg-[#e6f7ef] p-3 text-sm">
                      <strong>{item.label}</strong>
                      {" — "}
                      {item.striker} vs {item.bowler}
                      {item.wicket && ` | ${item.dismissedPlayer}: ${item.wicketType}`}
                    </div>
                  ))}
                {history.length === 0 && (
                  <p className="text-sm text-slate-500">Abhi koi ball record nahi hai.</p>
                )}
              </div>
            </div>
          </>
        )}

        {matches.length === 0 && (
          <p className="rounded-2xl bg-[#102a43] p-4 text-white">
            Pehle Teams & Players mein teams save karein, phir Match Management mein match create karein.
          </p>
        )}
      </section>
    
      <AdminCommentaryBox />
    </main>
  );
}
