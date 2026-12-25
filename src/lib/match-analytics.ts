export type BallRecord = {
  batter: string;
  bowler: string;
  runs: number;
  extras?: number;
  wicket?: boolean;
  wicketType?: string;
  legal?: boolean;
};

export function calculateBattingStats(balls: BallRecord[]) {
  const stats: Record<string, {
    runs: number;
    balls: number;
    fours: number;
    sixes: number;
    out: boolean;
    strikeRate: number;
  }> = {};

  for (const ball of balls) {
    const name = ball.batter || "Unknown";
    stats[name] ??= {
      runs: 0, balls: 0, fours: 0, sixes: 0, out: false, strikeRate: 0,
    };

    const player = stats[name];
    const extras = ball.extras || 0;
    const isWide = ball.wicketType === "Wide";

    player.runs += ball.runs || 0;

    if (ball.legal !== false && !isWide) player.balls += 1;
    if (ball.runs === 4) player.fours += 1;
    if (ball.runs === 6) player.sixes += 1;
    if (ball.wicket) player.out = true;
  }

  for (const player of Object.values(stats)) {
    player.strikeRate = player.balls
      ? Number(((player.runs / player.balls) * 100).toFixed(2))
      : 0;
  }

  return stats;
}

export function calculateBowlingStats(balls: BallRecord[]) {
  const stats: Record<string, {
    runsConceded: number;
    wickets: number;
    legalBalls: number;
    overs: string;
    economy: number;
  }> = {};

  for (const ball of balls) {
    const name = ball.bowler || "Unknown";
    stats[name] ??= {
      runsConceded: 0, wickets: 0, legalBalls: 0, overs: "0.0", economy: 0,
    };

    const player = stats[name];
    const extras = ball.extras || 0;
    const isWideOrNoBall =
      ball.wicketType === "Wide" || ball.wicketType === "No Ball";

    player.runsConceded += (ball.runs || 0) + extras;

    if (ball.legal !== false && !isWideOrNoBall) {
      player.legalBalls += 1;
    }

    if (
      ball.wicket &&
      !["Run Out", "Obstructing the Field", "Retired Out"].includes(
        ball.wicketType || ""
      )
    ) {
      player.wickets += 1;
    }
  }

  for (const player of Object.values(stats)) {
    const overs = Math.floor(player.legalBalls / 6);
    const ballsLeft = player.legalBalls % 6;
    player.overs = `${overs}.${ballsLeft}`;
    player.economy = player.legalBalls
      ? Number(
          (player.runsConceded / (player.legalBalls / 6)).toFixed(2)
        )
      : 0;
  }

  return stats;
}
