import { generateCommentary } from "./live-commentary";
import {
  calculateBattingStats,
  calculateBowlingStats,
  type BallRecord,
} from "./match-analytics";
import { calculatePlayerOfMatch, type MatchPlayer } from "./player-of-match";

export function generateMatchReport(
  balls: BallRecord[],
  players: MatchPlayer[]
) {
  const batting = calculateBattingStats(balls);
  const bowling = calculateBowlingStats(balls);
  const performers = calculatePlayerOfMatch(players);

  const totalRuns = balls.reduce(
    (sum, ball) => sum + (ball.runs || 0) + (ball.extras || 0),
    0
  );

  const totalWickets = balls.filter((ball) => ball.wicket).length;

  return {
    totalRuns,
    totalWickets,
    totalBalls: balls.filter((ball) => ball.legal !== false).length,
    batting,
    bowling,
    playerOfMatch: performers[0] ?? null,
    topPerformers: performers.slice(0, 5),
  };
}

export function generateBallUpdate(ball: BallRecord) {
  return generateCommentary({
    batter: ball.batter,
    bowler: ball.bowler,
    runs: ball.runs,
    extraRuns: ball.extras,
    wicket: ball.wicket,
    wicketType: ball.wicketType,
    legal: ball.legal,
  });
}
