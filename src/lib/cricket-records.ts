import type { BallRecord } from "./match-analytics";

export function calculateMatchRecords(balls: BallRecord[]) {
  const batters: Record<string, number> = {};
  const bowlers: Record<string, number> = {};
  const partnerships: { batter: string; runs: number }[] = [];

  let sixes = 0;
  let fours = 0;
  let wickets = 0;
  let extras = 0;
  let currentPartnership = 0;
  let currentBatter = "";

  for (const ball of balls) {
    const runs = ball.runs || 0;
    const extra = ball.extras || 0;

    batters[ball.batter] = (batters[ball.batter] || 0) + runs;
    bowlers[ball.bowler] = (bowlers[ball.bowler] || 0) + runs + extra;

    if (runs === 4) fours++;
    if (runs === 6) sixes++;
    if (ball.wicket) {
      wickets++;
      if (currentBatter) {
        partnerships.push({
          batter: currentBatter,
          runs: currentPartnership,
        });
      }
      currentPartnership = 0;
    } else {
      currentPartnership += runs + extra;
    }

    extras += extra;
    currentBatter = ball.batter;
  }

  return {
    topScorer: Object.entries(batters).sort((a, b) => b[1] - a[1])[0] || null,
    mostExpensiveBowler: Object.entries(bowlers).sort((a, b) => b[1] - a[1])[0] || null,
    fours,
    sixes,
    wickets,
    extras,
    highestPartnership: Math.max(
      0,
      ...partnerships.map((partnership) => partnership.runs),
      currentPartnership
    ),
    totalRuns: balls.reduce(
      (sum, ball) => sum + (ball.runs || 0) + (ball.extras || 0),
      0
    ),
  };
}
