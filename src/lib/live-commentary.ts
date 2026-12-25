export type DeliveryCommentary = {
  batter: string;
  bowler: string;
  runs: number;
  extraRuns?: number;
  extraType?: string;
  wicket?: boolean;
  wicketType?: string;
  legal?: boolean;
  totalRuns?: number;
  wickets?: number;
  overs?: string;
};

export function generateCommentary(ball: DeliveryCommentary): string {
  const batter = ball.batter || "Batter";
  const bowler = ball.bowler || "Bowler";
  const runs = ball.runs || 0;
  const extras = ball.extraRuns || 0;

  if (ball.wicket) {
    return `OUT! ${bowler} dismisses ${batter} (${ball.wicketType || "Wicket"}).`;
  }

  if (ball.extraType === "Wide") {
    return `Wide ball by ${bowler}. ${extras} extra run(s).`;
  }

  if (ball.extraType === "No Ball") {
    return `No ball by ${bowler}! ${extras} extra run(s).`;
  }

  if (runs === 6) return `SIX! ${batter} smashes ${bowler} for six.`;
  if (runs === 4) return `FOUR! Beautiful boundary by ${batter}.`;
  if (runs === 0) return `Dot ball! ${bowler} keeps ${batter} quiet.`;
  if (runs === 1) return `${batter} takes a single.`;
  if (runs === 2) return `${batter} runs two.`;
  if (runs === 3) return `${batter} runs three.`;

  return `${batter} scores ${runs + extras} runs off ${bowler}.`;
}

export function generateScoreSummary(ball: DeliveryCommentary): string {
  const score = ball.totalRuns ?? 0;
  const wickets = ball.wickets ?? 0;
  const overs = ball.overs ?? "0.0";

  return `Score: ${score}/${wickets} in ${overs} overs`;
}
