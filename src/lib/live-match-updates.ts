import type { BallRecord } from "./match-analytics";
import {
  createCommentaryEntry,
  getCommentaryFeed,
  type CommentaryEntry,
} from "./commentary-feed";
import { generateBallUpdate } from "./cricket-match-engine";

export function buildLiveMatchUpdates(
  balls: BallRecord[],
  matchId: string
) {
  const commentary: CommentaryEntry[] = balls.map((ball, index) => {
    const id = `${matchId}-${index}`;

    return createCommentaryEntry(
      {
        batter: ball.batter,
        bowler: ball.bowler,
        runs: ball.runs,
        extraRuns: ball.extras,
        wicket: ball.wicket,
        wicketType: ball.wicketType,
        legal: ball.legal,
      },
      id
    );
  });

  return {
    latestCommentary: getCommentaryFeed(commentary, 30),
    latestBall: balls.length
      ? generateBallUpdate(balls[balls.length - 1])
      : "Match is waiting to start.",
    totalDeliveries: balls.length,
    totalRuns: balls.reduce(
      (sum, ball) => sum + (ball.runs || 0) + (ball.extras || 0),
      0
    ),
    wickets: balls.filter((ball) => ball.wicket).length,
  };
}
