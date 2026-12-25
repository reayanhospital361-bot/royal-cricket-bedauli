export type PlayerPerformance = {
  runs?: number;
  ballsFaced?: number;
  fours?: number;
  sixes?: number;
  wickets?: number;
  runsConceded?: number;
  oversBowled?: number;
  catches?: number;
  stumpings?: number;
  runOuts?: number;
};

export function calculatePlayerRating(
  performance: PlayerPerformance
): number {
  const runs = performance.runs || 0;
  const balls = performance.ballsFaced || 0;
  const wickets = performance.wickets || 0;
  const conceded = performance.runsConceded || 0;
  const overs = performance.oversBowled || 0;

  const batting = Math.min(
    50,
    runs * 0.35 +
      (performance.fours || 0) * 0.5 +
      (performance.sixes || 0) * 1 +
      (balls > 0 ? (runs / balls) * 10 : 0)
  );

  const bowling = Math.min(
    35,
    wickets * 7 + (overs > 0 ? Math.max(0, 8 - conceded / overs) : 0)
  );

  const fielding = Math.min(
    15,
    (performance.catches || 0) * 3 +
      (performance.stumpings || 0) * 4 +
      (performance.runOuts || 0) * 3
  );

  return Number(Math.min(100, batting + bowling + fielding).toFixed(1));
}

export function getPerformanceGrade(rating: number): string {
  if (rating >= 85) return "Excellent";
  if (rating >= 70) return "Very Good";
  if (rating >= 55) return "Good";
  if (rating >= 40) return "Average";
  return "Needs Improvement";
}
