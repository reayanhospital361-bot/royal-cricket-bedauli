export type TeamMatchResult = {
  teamId: string;
  opponentId: string;
  runsScored: number;
  oversFaced: number;
  allOut: boolean;
  runsConceded: number;
  oversBowled: number;
  won: boolean;
  tied?: boolean;
  noResult?: boolean;
};

export type TeamStanding = {
  teamId: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  runsScored: number;
  oversFaced: number;
  runsConceded: number;
  oversBowled: number;
  netRunRate: number;
};

function oversToBalls(overs: number): number {
  const value = Math.max(0, Number(overs) || 0);
  const wholeOvers = Math.floor(value);
  const balls = Math.round((value - wholeOvers) * 10);

  if (balls > 5) {
    throw new Error(`Invalid cricket overs: ${overs}`);
  }

  return wholeOvers * 6 + balls;
}

export function calculateNetRunRate(
  runsScored: number,
  oversFaced: number,
  runsConceded: number,
  oversBowled: number
): number {
  const facedBalls = oversToBalls(oversFaced);
  const bowledBalls = oversToBalls(oversBowled);

  if (!facedBalls || !bowledBalls) return 0;

  return Number(
    (
      (runsScored * 6) / facedBalls -
      (runsConceded * 6) / bowledBalls
    ).toFixed(3)
  );
}

export function calculateTournamentStandings(
  results: TeamMatchResult[]
): TeamStanding[] {
  const standings = new Map<string, TeamStanding>();

  const getTeam = (id: string): TeamStanding => {
    if (!standings.has(id)) {
      standings.set(id, {
        teamId: id,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        noResult: 0,
        points: 0,
        runsScored: 0,
        oversFaced: 0,
        runsConceded: 0,
        oversBowled: 0,
        netRunRate: 0,
      });
    }

    return standings.get(id)!;
  };

  for (const match of results) {
    const team = getTeam(match.teamId);

    if (match.noResult) {
      team.noResult++;
      team.points++;
      continue;
    }

    team.played++;
    team.runsScored += match.runsScored;
    team.oversFaced += match.oversFaced;
    team.runsConceded += match.runsConceded;
    team.oversBowled += match.oversBowled;

    if (match.tied) {
      team.tied++;
      team.points++;
    } else if (match.won) {
      team.won++;
      team.points += 2;
    } else {
      team.lost++;
    }
  }

  return Array.from(standings.values())
    .map((team) => ({
      ...team,
      netRunRate: calculateNetRunRate(
        team.runsScored,
        team.oversFaced,
        team.runsConceded,
        team.oversBowled
      ),
    }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.netRunRate - a.netRunRate ||
        b.won - a.won
    );
}
