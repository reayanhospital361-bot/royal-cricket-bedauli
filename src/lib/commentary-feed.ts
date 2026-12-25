import { generateCommentary, type DeliveryCommentary } from "./live-commentary";

export type CommentaryEntry = {
  id: string;
  text: string;
  createdAt: number;
  runs: number;
  wicket: boolean;
};

export function createCommentaryEntry(
  ball: DeliveryCommentary,
  id: string
): CommentaryEntry {
  return {
    id,
    text: generateCommentary(ball),
    createdAt: Date.now(),
    runs: (ball.runs || 0) + (ball.extraRuns || 0),
    wicket: Boolean(ball.wicket),
  };
}

export function getCommentaryFeed(
  entries: CommentaryEntry[],
  limit = 30
): CommentaryEntry[] {
  return [...entries]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);
}

export function getInningsSummary(entries: CommentaryEntry[]) {
  return {
    totalRuns: entries.reduce((sum, item) => sum + item.runs, 0),
    totalWickets: entries.filter((item) => item.wicket).length,
    totalBoundaries: entries.filter(
      (item) => item.runs === 4 || item.runs === 6
    ).length,
    totalSixes: entries.filter((item) => item.runs === 6).length,
    totalFours: entries.filter((item) => item.runs === 4).length,
  };
}
