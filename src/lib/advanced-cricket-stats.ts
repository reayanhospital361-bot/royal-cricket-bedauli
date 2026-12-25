export type AdvancedMatchStats = {
  runs: number;
  wickets: number;
  balls: number;
  totalOvers: number;
  target?: number;
};

export function calculateRunRate(runs: number, balls: number) {
  if (balls <= 0) return "0.00";
  return ((runs * 6) / balls).toFixed(2);
}

export function calculateRequiredRunRate(
  target: number,
  currentRuns: number,
  ballsRemaining: number
) {
  const runsNeeded = Math.max(0, target - currentRuns);
  if (ballsRemaining <= 0) return runsNeeded > 0 ? "N/A" : "0.00";
  return ((runsNeeded * 6) / ballsRemaining).toFixed(2);
}

export function calculateMatchProgress(stats: AdvancedMatchStats) {
  const overs = Math.floor(stats.balls / 6);
  const balls = stats.balls % 6;
  const remaining = stats.target
    ? Math.max(0, stats.target - stats.runs)
    : 0;

  return {
    score: `${stats.runs}/${stats.wickets}`,
    overs: `${overs}.${balls}`,
    runRate: calculateRunRate(stats.runs, stats.balls),
    runsNeeded: remaining,
    requiredRunRate: stats.target
      ? calculateRequiredRunRate(
          stats.target,
          stats.runs,
          Math.max(0, stats.totalOvers * 6 - stats.balls)
        )
      : null,
    progress: stats.totalOvers > 0
      ? Math.min(100, (stats.balls / (stats.totalOvers * 6)) * 100)
      : 0,
  };
}
