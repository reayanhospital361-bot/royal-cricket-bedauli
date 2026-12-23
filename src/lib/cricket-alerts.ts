import { auth } from "@/lib/firebase";

type AlertType = "wicket" | "started" | "result" | "tournament" | "milestone" | "player-of-match" | "tournament-winner";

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
