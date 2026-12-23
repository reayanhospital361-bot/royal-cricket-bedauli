export type TournamentMatch = {
  id: string;
  teamA?: string;
  teamB?: string;
  tournament?: string;
  tournamentId?: string;
  status?: string;
  overs?: number;
  winnerTeam?: string;
  winner?: string;
  result?: string;
  resultType?: string;
  noResult?: boolean;
  inningsScores?: Record<string, {
    runs?: number;
    wickets?: number;
    balls?: number;
    battingTeam?: string;
  }>;
};

export type Standing = {
  team: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  runsFor: number;
  ballsFor: number;
  runsAgainst: number;
  ballsAgainst: number;
  nrr: number;
};

export function makeTournamentStandings(
  matches: TournamentMatch[],
  tournamentName: string,
  registeredTeams: string[] = [],
  tournamentId?: string
): Standing[] {
  const rows = new Map<string, Standing>();

  function getTeam(name: string) {
    if (!rows.has(name)) {
      rows.set(name, {
        team: name,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        noResult: 0,
        points: 0,
        runsFor: 0,
        ballsFor: 0,
        runsAgainst: 0,
        ballsAgainst: 0,
        nrr: 0
      });
    }
    return rows.get(name)!;
  }

  registeredTeams.filter(Boolean).forEach(getTeam);

  const selected = matches.filter(m => {
    if (tournamentId && m.tournamentId) {
      return m.tournamentId === tournamentId;
    }
    return (m.tournament || "Friendly").trim() === tournamentName;
  });

  for (const match of selected) {
    const teamA = match.teamA || "";
    const teamB = match.teamB || "";
    if (!teamA || !teamB || teamA === teamB) continue;

    const a = getTeam(teamA);
    const b = getTeam(teamB);

    if (match.status !== "Completed") continue;

    const resultText = [
      match.result || "",
      match.resultType || ""
    ].join(" ").toLowerCase();

    const isNoResult =
      match.noResult === true ||
      resultText.includes("no result") ||
      resultText.includes("abandoned") ||
      resultText.includes("washout");

    a.played++;
    b.played++;

    if (isNoResult) {
      a.noResult++;
      b.noResult++;
      a.points++;
      b.points++;
      continue;
    }

    const first = match.inningsScores?.["1"];
    const second = match.inningsScores?.["2"];

    if (!first || !second) {
      if (!match.winnerTeam && !match.winner) {
        a.noResult++;
        b.noResult++;
        a.points++;
        b.points++;
      } else {
        const winner = match.winnerTeam === "B" ||
          match.winner === teamB ? b : a;
        const loser = winner === a ? b : a;
        winner.won++;
        winner.points += 2;
        loser.lost++;
      }
      continue;
    }

    const battingName = (innings: typeof first, fallback: string) => {
      if (innings.battingTeam === "A") return teamA;
      if (innings.battingTeam === "B") return teamB;
      return fallback;
    };

    const firstName = battingName(first, teamA);
    const secondName = battingName(second, teamB);

    if (firstName === secondName) {
      a.noResult++;
      b.noResult++;
      a.points++;
      b.points++;
      continue;
    }

    const firstTeam = getTeam(firstName);
    const secondTeam = getTeam(secondName);

    const quota = Math.max(1, Number(match.overs || 10) * 6);
    const firstRuns = Number(first.runs || 0);
    const secondRuns = Number(second.runs || 0);

    const firstBalls = Number(first.wickets || 0) >= 10
      ? quota : Math.max(0, Number(first.balls || 0));
    const secondBalls = Number(second.wickets || 0) >= 10
      ? quota : Math.max(0, Number(second.balls || 0));

    firstTeam.runsFor += firstRuns;
    firstTeam.ballsFor += firstBalls;
    firstTeam.runsAgainst += secondRuns;
    firstTeam.ballsAgainst += secondBalls;

    secondTeam.runsFor += secondRuns;
    secondTeam.ballsFor += secondBalls;
    secondTeam.runsAgainst += firstRuns;
    secondTeam.ballsAgainst += firstBalls;

    const winnerTeam =
      match.winnerTeam === "A" ? teamA :
      match.winnerTeam === "B" ? teamB :
      match.winner === teamA ? teamA :
      match.winner === teamB ? teamB : "";

    if (winnerTeam) {
      const winner = getTeam(winnerTeam);
      const loser = winnerTeam === teamA ? b : a;
      winner.won++;
      winner.points += 2;
      loser.lost++;
    } else if (firstRuns === secondRuns) {
      a.tied++;
      b.tied++;
      a.points++;
      b.points++;
    } else {
      const winner = firstRuns > secondRuns ? firstTeam : secondTeam;
      const loser = winner === firstTeam ? secondTeam : firstTeam;
      winner.won++;
      winner.points += 2;
      loser.lost++;
    }
  }

  const result = [...rows.values()];

  for (const row of result) {
    const runRateFor = row.ballsFor > 0
      ? row.runsFor * 6 / row.ballsFor : 0;
    const runRateAgainst = row.ballsAgainst > 0
      ? row.runsAgainst * 6 / row.ballsAgainst : 0;
    row.nrr = runRateFor - runRateAgainst;
  }

  return result.sort((x, y) =>
    y.points - x.points ||
    y.nrr - x.nrr ||
    y.won - x.won ||
    y.team.localeCompare(x.team)
  );
}
