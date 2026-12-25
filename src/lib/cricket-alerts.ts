import { auth } from "@/lib/firebase";

type AlertType = "wicket" | "started" | "result" | "tournament" | "milestone" | "player-of-match" | "tournament-winner" | "superover" | "innings";

export async function sendCricketAlert(
  type: AlertType,
  title: string,
  body: string,
  link = "/"
) {
  const user = auth.currentUser;
  if (!user) return;

  const idToken = await user.getIdToken();

  const response = await fetch("/api/push/automatic", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ type, title, body, link }),
  });

  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.error || "Notification failed");
  }

  return response.json();
}


export function sendPlayerOfMatchAlert(
  playerName: string,
  matchName: string
) {
  return sendCricketAlert(
    "player-of-match",
    `Player of the Match: ${playerName}`,
    `${playerName} has been named Player of the Match in ${matchName}.`,
    "/scorecards"
  );
}

export function sendTournamentWinnerAlert(
  teamName: string,
  tournamentName: string
) {
  return sendCricketAlert(
    "tournament-winner",
    `Tournament Winner: ${teamName}`,
    `${teamName} has won ${tournamentName}!`,
    "/tournament-center"
  );
}


export async function notifyPlayerOfMatch(
  playerName: string,
  matchName: string
) {
  if (!playerName?.trim() || !matchName?.trim()) return;
  return sendCricketAlert(
    "player-of-match",
    `🏆 Player of the Match: ${playerName}`,
    `${playerName} has been named Player of the Match in ${matchName}.`,
    "/scorecards"
  );
}

export async function notifyTournamentWinner(
  teamName: string,
  tournamentName: string
) {
  if (!teamName?.trim() || !tournamentName?.trim()) return;
  return sendCricketAlert(
    "tournament-winner",
    `🏆 Tournament Winner: ${teamName}`,
    `${teamName} has won ${tournamentName}! Congratulations!`,
    "/tournament-center"
  );
}


export async function sendFinalMatchAlert(
  winner: string,
  teamA: string,
  teamB: string
) {
  if (!winner?.trim()) return;
  return sendCricketAlert(
    "result",
    `🏆 Match Result: ${winner} won!`,
    `${winner} defeated ${winner === teamA ? teamB : teamA}.`,
    "/scorecards"
  );
}


export async function sendMatchStartedAlert(matchName: string) {
  if (!matchName?.trim()) return;
  return sendCricketAlert(
    "started",
    "🏏 Match Started!",
    `${matchName} has started. Follow live scores now!`,
    "/live-score"
  );
}

export async function sendWicketAlert(
  playerName: string,
  teamName: string,
  score: string
) {
  if (!playerName?.trim()) return;
  return sendCricketAlert(
    "wicket",
    "🚨 WICKET!",
    `${playerName} is out for ${teamName}. Current score: ${score}`,
    "/live-score"
  );
}


export async function sendCenturyAlert(player: string, runs: number) {
  if (!player?.trim() || runs < 100) return;
  return sendCricketAlert(
    "milestone",
    `💯 CENTURY! ${player}`,
    `${player} has scored a magnificent ${runs} runs!`,
    "/scorecards"
  );
}

export async function sendFiveWicketAlert(player: string, wickets: number) {
  if (!player?.trim() || wickets < 5) return;
  return sendCricketAlert(
    "milestone",
    `🔥 FIVE-WICKET HAUL! ${player}`,
    `${player} has taken ${wickets} wickets!`,
    "/scorecards"
  );
}

export async function sendHalfCenturyAlert(player: string, runs: number) {
  if (!player?.trim() || runs < 50 || runs >= 100) return;
  return sendCricketAlert(
    "milestone",
    `🏏 HALF CENTURY! ${player}`,
    `${player} has scored ${runs} runs!`,
    "/scorecards"
  );
}


export async function sendDoubleCenturyAlert(player: string, runs: number) {
  if (!player?.trim() || runs < 200) return;
  return sendCricketAlert(
    "milestone",
    `🚀 DOUBLE CENTURY! ${player}`,
    `${player} has scored an incredible ${runs} runs!`,
    "/records"
  );
}

export async function sendTenWicketAlert(player: string, wickets: number) {
  if (!player?.trim() || wickets < 10) return;
  return sendCricketAlert(
    "milestone",
    `🏆 TEN-WICKET HAUL! ${player}`,
    `${player} has taken ${wickets} wickets!`,
    "/records"
  );
}

export async function sendHatTrickAlert(player: string) {
  if (!player?.trim()) return;
  return sendCricketAlert(
    "milestone",
    `🎯 HAT-TRICK! ${player}`,
    `${player} has taken three wickets in consecutive deliveries!`,
    "/records"
  );
}


export async function sendPlayerRecordAlert(
  player: string,
  record: string,
  value: string
) {
  if (!player?.trim() || !record?.trim()) return;
  return sendCricketAlert(
    "milestone",
    `🏆 NEW RECORD: ${player}`,
    `${player} has achieved a new record: ${record} (${value}).`,
    "/records"
  );
}

export async function sendPartnershipAlert(
  playerOne: string,
  playerTwo: string,
  runs: number
) {
  if (!playerOne?.trim() || !playerTwo?.trim() || runs < 50) return;
  return sendCricketAlert(
    "milestone",
    `🤝 ${runs}-RUN PARTNERSHIP!`,
    `${playerOne} and ${playerTwo} have added ${runs} runs together.`,
    "/scorecards"
  );
}

export async function sendPlayerRankingAlert(
  player: string,
  ranking: string
) {
  if (!player?.trim() || !ranking?.trim()) return;
  return sendCricketAlert(
    "milestone",
    `⭐ Player Ranking Update`,
    `${player} is now ranked ${ranking}.`,
    "/rankings"
  );
}


export async function sendSuperOverAlert(matchName: string) {
  if (!matchName?.trim()) return;
  return sendCricketAlert(
    "superover",
    "🔥 SUPER OVER!",
    `${matchName} is heading into a Super Over!`,
    "/live-score"
  );
}

export async function sendInningsBreakAlert(
  matchName: string,
  score: string
) {
  if (!matchName?.trim()) return;
  return sendCricketAlert(
    "innings",
    "🏏 INNINGS BREAK",
    `${matchName}: Innings completed. Score: ${score}`,
    "/live-score"
  );
}

export async function sendCloseFinishAlert(
  matchName: string,
  runsNeeded: number,
  ballsRemaining: number
) {
  if (!matchName?.trim() || runsNeeded < 1 || ballsRemaining < 1) return;
  return sendCricketAlert(
    "milestone",
    "⚡ CLOSE FINISH!",
    `${matchName}: ${runsNeeded} runs needed from ${ballsRemaining} balls!`,
    "/live-score"
  );
}


export async function sendCommentaryAlert(
  matchName: string,
  commentary: string
) {
  if (!matchName?.trim() || !commentary?.trim()) return;
  return sendCricketAlert(
    "milestone",
    `🎙️ ${matchName} - Live Update`,
    commentary,
    "/live-score"
  );
}

export async function sendLastOverAlert(
  matchName: string,
  battingTeam: string
) {
  if (!matchName?.trim() || !battingTeam?.trim()) return;
  return sendCricketAlert(
    "milestone",
    "🔥 Final Over!",
    `${matchName}: ${battingTeam} is batting in the final over!`,
    "/live-score"
  );
}

export async function sendChaseAlert(
  matchName: string,
  target: number,
  runsNeeded: number,
  ballsRemaining: number
) {
  if (!matchName?.trim() || target < 1 || runsNeeded < 0 || ballsRemaining < 0) return;
  return sendCricketAlert(
    "milestone",
    "🏏 Run Chase Update",
    `${matchName}: Target ${target}. ${runsNeeded} runs needed from ${ballsRemaining} balls.`,
    "/live-score"
  );
}


export async function sendMatchHighlightAlert(
  matchName: string,
  highlight: string
) {
  if (!matchName?.trim() || !highlight?.trim()) return;
  return sendCricketAlert(
    "milestone",
    `⭐ Match Highlight: ${matchName}`,
    highlight,
    "/live-score"
  );
}


/* Unified cricket notification helpers */

export async function sendFinalResultAlert(
  matchName: string,
  winner: string
) {
  if (!matchName?.trim() || !winner?.trim()) return;
  return sendCricketAlert(
    "result",
    `🏆 ${winner} won the match!`,
    `${matchName}: Congratulations to ${winner}!`,
    "/scorecards"
  );
}

export async function sendAwardAlert(
  playerName: string,
  matchName: string
) {
  if (!playerName?.trim() || !matchName?.trim()) return;
  return notifyPlayerOfMatch(playerName, matchName);
}

export async function sendChampionAlert(
  teamName: string,
  tournamentName: string
) {
  if (!teamName?.trim() || !tournamentName?.trim()) return;
  return notifyTournamentWinner(teamName, tournamentName);
}

export async function sendMatchUpdateAlert(
  matchName: string,
  message: string
) {
  if (!matchName?.trim() || !message?.trim()) return;
  return sendCricketAlert(
    "milestone",
    `🏏 ${matchName}`,
    message,
    "/live-score"
  );
}


/* Prevent repeated alerts for the same event during one browser session. */
const sentCricketAlerts = new Set<string>();

export async function sendCricketAlertOnce(
  eventId: string,
  type: AlertType,
  title: string,
  body: string,
  link = "/"
) {
  const key = `${type}:${eventId}`;
  if (!eventId?.trim() || sentCricketAlerts.has(key)) return;

  sentCricketAlerts.add(key);
  try {
    return await sendCricketAlert(type, title, body, link);
  } catch (error) {
    sentCricketAlerts.delete(key);
    throw error;
  }
}


export async function sendCricketEventAlert(
  eventId: string,
  eventType: AlertType,
  title: string,
  message: string,
  destination = "/live-score"
) {
  if (!eventId?.trim() || !title?.trim() || !message?.trim()) return;

  return sendCricketAlertOnce(
    eventId,
    eventType,
    title,
    message,
    destination
  );
}

export async function sendAwardEvent(
  matchId: string,
  playerName: string,
  matchName: string
) {
  return sendCricketEventAlert(
    `${matchId}:player-of-match:${playerName}`,
    "player-of-match",
    `🏆 Player of the Match: ${playerName}`,
    `${playerName} has been awarded Player of the Match in ${matchName}.`,
    "/scorecards"
  );
}

export async function sendTournamentWinnerEvent(
  tournamentId: string,
  teamName: string,
  tournamentName: string
) {
  return sendCricketEventAlert(
    `${tournamentId}:winner:${teamName}`,
    "tournament-winner",
    `🏆 Tournament Winner: ${teamName}`,
    `${teamName} has won ${tournamentName}!`,
    "/tournament-center"
  );
}
