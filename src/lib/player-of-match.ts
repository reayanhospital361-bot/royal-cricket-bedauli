import {
  calculatePlayerRating,
  getPerformanceGrade,
  type PlayerPerformance,
} from "./player-rating";

export type MatchPlayer = PlayerPerformance & {
  id: string;
  name: string;
  teamName: string;
};

export function calculatePlayerOfMatch(players: MatchPlayer[]) {
  const results = players.map((player) => {
    const rating = calculatePlayerRating(player);

    return {
      ...player,
      rating,
      grade: getPerformanceGrade(rating),
    };
  });

  return results.sort((a, b) => b.rating - a.rating);
}

export function getPlayerOfMatch(players: MatchPlayer[]) {
  return calculatePlayerOfMatch(players)[0] ?? null;
}

export function getTopPerformers(players: MatchPlayer[], limit = 5) {
  return calculatePlayerOfMatch(players).slice(0, limit);
}
