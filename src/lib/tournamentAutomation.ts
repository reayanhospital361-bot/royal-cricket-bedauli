export type TournamentTeam = {
  id: string;
  name: string;
  players?: string[];
};

export type TournamentFixture = {
  teamA: TournamentTeam;
  teamB: TournamentTeam;
  groupName?: string;
  round: string;
  fixtureNumber: number;
  fixtureGenerated: true;
};

export type TournamentGroup = {
  name: string;
  teams: TournamentTeam[];
};

function shuffledGroups(
  teams: TournamentTeam[],
  groupCount: number
): TournamentGroup[] {
  const count = Math.max(1, Math.min(groupCount, teams.length));
  const groups: TournamentGroup[] = Array.from(
    { length: count },
    (_, index) => ({
      name: `Group ${String.fromCharCode(65 + index)}`,
      teams: [],
    })
  );

  // Snake distribution keeps groups reasonably balanced.
  let direction = 1;
  let position = 0;

  for (const team of teams) {
    groups[position].teams.push(team);
    position += direction;

    if (position >= count) {
      direction = -1;
      position = count - 1;
    } else if (position < 0) {
      direction = 1;
      position = 0;
    }
  }

  return groups;
}

function roundRobin(
  teams: TournamentTeam[],
  groupName?: string,
  startingNumber = 1
): TournamentFixture[] {
  const list = [...teams];

  if (list.length < 2) return [];

  if (list.length % 2 !== 0) {
    list.push({ id: "BYE", name: "BYE", players: [] });
  }

  const total = list.length;
  const rounds = total - 1;
  const half = total / 2;
  const fixtures: TournamentFixture[] = [];
  let number = startingNumber;

  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < half; i++) {
      const a = list[i];
      const b = list[total - 1 - i];

      if (a.id !== "BYE" && b.id !== "BYE") {
        fixtures.push({
          teamA: a,
          teamB: b,
          groupName,
          round: groupName
            ? `${groupName} - Round ${round + 1}`
            : `League Round ${round + 1}`,
          fixtureNumber: number++,
          fixtureGenerated: true,
        });
      }
    }

    const fixed = list[0];
    const rotating = list.slice(1);
    rotating.unshift(rotating.pop()!);
    list.splice(0, list.length, fixed, ...rotating);
  }

  return fixtures;
}

export function createGroupStage(
  teams: TournamentTeam[],
  groupCount: number
): {
  groups: TournamentGroup[];
  fixtures: TournamentFixture[];
} {
  const groups = shuffledGroups(teams, groupCount);
  let number = 1;
  const fixtures: TournamentFixture[] = [];

  for (const group of groups) {
    const groupFixtures = roundRobin(group.teams, group.name, number);
    fixtures.push(...groupFixtures);
    number += groupFixtures.length;
  }

  return { groups, fixtures };
}

export function createLeagueFixtures(
  teams: TournamentTeam[]
): TournamentFixture[] {
  return roundRobin(teams);
}

export function createKnockoutFixtures(
  teams: TournamentTeam[],
  roundName = "Round of 16"
): TournamentFixture[] {
  const fixtures: TournamentFixture[] = [];
  let number = 1;

  for (let i = 0; i + 1 < teams.length; i += 2) {
    fixtures.push({
      teamA: teams[i],
      teamB: teams[i + 1],
      round: roundName,
      fixtureNumber: number++,
      fixtureGenerated: true,
    });
  }

  return fixtures;
}

export function getNextKnockoutRound(
  winners: TournamentTeam[],
  currentRound: string
): TournamentFixture[] {
  const nextRound =
    currentRound.toLowerCase().includes("quarter")
      ? "Semi-final"
      : currentRound.toLowerCase().includes("semi")
        ? "Final"
        : "Next Knockout Round";

  return createKnockoutFixtures(winners, nextRound);
}

export function getGroupQualifiers(
  standings: { team: string; points: number; nrr: number }[],
  qualifiersPerGroup: number
): string[] {
  return standings
    .slice()
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.nrr - a.nrr ||
        a.team.localeCompare(b.team)
    )
    .slice(0, Math.max(1, qualifiersPerGroup))
    .map((row) => row.team);
}
