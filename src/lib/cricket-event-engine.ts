import { generateCommentary } from "./live-commentary";
import { sendCricketAlertOnce } from "./cricket-alerts";

export type CricketEvent = {
  id: string;
  matchId: string;
  batter: string;
  bowler: string;
  runs: number;
  extras?: number;
  wicket?: boolean;
  wicketType?: string;
  score: number;
  wickets: number;
  overs: string;
};

export function processCricketEvent(event: CricketEvent) {
  const commentary = generateCommentary({
    batter: event.batter,
    bowler: event.bowler,
    runs: event.runs,
    extraRuns: event.extras,
    wicket: event.wicket,
    wicketType: event.wicketType,
    totalRuns: event.score,
    wickets: event.wickets,
    overs: event.overs,
  });

  const alert = event.wicket
    ? {
        type: "wicket" as const,
        title: "Wicket Alert!",
        body: `${event.batter} is out. ${event.score}/${event.wickets}`,
      }
    : event.runs === 4 || event.runs === 6
      ? {
          type: "milestone" as const,
          title: event.runs === 6 ? "SIX!" : "FOUR!",
          body: `${event.batter} scores ${event.runs} runs!`,
        }
      : null;

  return {
    commentary,
    score: `${event.score}/${event.wickets}`,
    overs: event.overs,
    alert,
  };
}

export async function publishCricketEvent(event: CricketEvent) {
  const result = processCricketEvent(event);

  if (result.alert) {
    await sendCricketAlertOnce(
      `${event.matchId}-${event.id}`,
      result.alert.type,
      result.alert.title,
      result.alert.body,
      "/live-score"
    );
  }

  return result;
}
