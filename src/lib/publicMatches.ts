import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";

export async function publishMatch(matchId: string) {
  const snapshot = await getDoc(doc(db, "publicMatches", matchId));
  if (!snapshot.exists()) return;

  const m = snapshot.data();
  const publicData = {
    id: matchId,
    teamA: m.teamA || "",
    teamB: m.teamB || "",
    matchDate: m.matchDate || "",
    overs: Number(m.overs || 0),
    venue: m.venue || "",
    tournament: m.tournament || "Friendly",
    status: m.status || "Upcoming",
    liveScore: m.liveScore || { runs: 0, wickets: 0, balls: 0, innings: 1 },
    inningsScores: m.inningsScores || {},
    currentBattingTeam: m.currentBattingTeam || "A",
    livePlayers: m.livePlayers || {},
    scoreHistory: m.scoreHistory || [],
    winner: m.winner || "",
    winnerTeam: m.winnerTeam || "",
    result: m.result || "",
    updatedAt: m.updatedAt || null,
  };

  await setDoc(doc(db, "publicMatches", matchId), {
    ...publicData,
    publishedAt: serverTimestamp(),
  });
}

export async function removePublicMatch(matchId: string) {
  await deleteDoc(doc(db, "publicMatches", matchId));
}
