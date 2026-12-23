import { sendCricketAlert } from "@/lib/cricket-alerts";

type MilestoneInput = {
  batterName: string;
  bowlerName: string;
  previousRuns: number;
  currentRuns: number;
  previousWickets: number;
  currentWickets: number;
  matchName: string;
};

export async function checkPlayerMilestones({
  batterName,
  bowlerName,
  previousRuns,
  currentRuns,
  previousWickets,
  currentWickets,
  matchName,
}: MilestoneInput) {
  const alerts: Promise<unknown>[] = [];

  for (const milestone of [50, 100]) {
    if (previousRuns < milestone && currentRuns >= milestone) {
      alerts.push(sendCricketAlert(
        "milestone",
        `${batterName} scored ${milestone} runs!`,
        `${batterName} reached ${milestone} runs in ${matchName}.`,
        "/live-score"
      ));
    }
  }

  for (const milestone of [5, 10]) {
    if (previousWickets < milestone && currentWickets >= milestone) {
      alerts.push(sendCricketAlert(
        "milestone",
        `${bowlerName} took ${milestone} wickets!`,
        `${bowlerName} reached ${milestone} wickets in ${matchName}.`,
        "/live-score"
      ));
    }
  }

  await Promise.allSettled(alerts);
}
