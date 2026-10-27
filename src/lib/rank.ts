import type { ProjectDoc, SessionUser } from "./types";

/**
 * Transparent discovery model. There is no hidden quality score and no
 * machine-learning ranking. Weights are intentionally readable and are
 * documented on /about and in the README.
 *
 * Freshness decays over four days. Engagement is logarithmic, so a project
 * with 10x the votes does not receive 10x the score, and recent activity is
 * weighted more heavily than lifetime totals. A small, time-limited boost
 * gives new work a fair chance without permanently promoting it.
 */
export const RANKING = {
  freshnessWeight: 1.8,
  freshnessHalfLifeHours: 42,
  voteWeight: 0.9,
  commentWeight: 1.15,
  bookmarkWeight: 0.55,
  helpfulWeight: 0.85,
  resolvedWeight: 0.5,
  recentVoteWeight: 1.25,
  discoveryBoost: 0.7,
  discoveryWindowDays: 7,
  discoveryVoteCeiling: 5,
  interestBoost: 0.7,
  interestCap: 2.1,
  followBoost: 1.1,
  maxPerCreatorPerPage: 2,
} as const;

export type RankContext = {
  now: Date;
  viewer?: SessionUser | null;
  viewerInterests?: string[];
  followingIds?: Set<string>;
  recentVotes?: Map<string, number>;
};

function logSignal(value: number): number {
  return Math.log1p(Math.max(0, value));
}

export function freshnessScore(publishedAt: Date | null | undefined, now: Date): number {
  if (!publishedAt) return 0;
  const ageHours = Math.max(0, (now.getTime() - publishedAt.getTime()) / 3_600_000);
  return Math.pow(0.5, ageHours / RANKING.freshnessHalfLifeHours);
}

export function scoreProject(project: ProjectDoc, context: RankContext): number {
  const recentVotes = context.recentVotes?.get(project._id.toHexString()) ?? 0;
  const ageDays = project.publishedAt
    ? (context.now.getTime() - project.publishedAt.getTime()) / 86_400_000
    : 999;

  let score =
    RANKING.freshnessWeight * freshnessScore(project.publishedAt, context.now) +
    RANKING.voteWeight * logSignal(Math.max(0, project.voteScore)) +
    RANKING.commentWeight * logSignal(project.commentCount) +
    RANKING.bookmarkWeight * logSignal(project.bookmarkCount) +
    RANKING.helpfulWeight * logSignal(project.helpfulCount) +
    RANKING.resolvedWeight * logSignal(project.resolvedCount) +
    RANKING.recentVoteWeight * logSignal(recentVotes);

  if (
    ageDays <= RANKING.discoveryWindowDays &&
    project.voteScore < RANKING.discoveryVoteCeiling
  ) {
    score += RANKING.discoveryBoost;
  }

  if (context.viewer && context.viewerInterests?.length) {
    const interests = new Set(context.viewerInterests.map((i) => i.toLowerCase()));
    const matches = project.technologies.filter((tech) =>
      interests.has(tech.toLowerCase()),
    ).length;
    score += Math.min(RANKING.interestCap, matches * RANKING.interestBoost);
  }

  if (context.followingIds?.has(project.ownerId.toHexString())) {
    score += RANKING.followBoost;
  }

  return score;
}

/**
 * Diversify a ranked list so one creator cannot occupy a whole page. The
 * overflow is retained and appended later, so nothing disappears.
 */
export function diversify(projects: ProjectDoc[], maxPerCreator = 2): ProjectDoc[] {
  const counts = new Map<string, number>();
  const primary: ProjectDoc[] = [];
  const overflow: ProjectDoc[] = [];
  for (const project of projects) {
    const owner = project.ownerId.toHexString();
    const count = counts.get(owner) ?? 0;
    if (count < maxPerCreator) {
      primary.push(project);
      counts.set(owner, count + 1);
    } else {
      overflow.push(project);
    }
  }
  return [...primary, ...overflow];
}

export function rankProjects(
  projects: ProjectDoc[],
  context: RankContext,
): ProjectDoc[] {
  const scored = projects
    .map((project) => ({ project, score: scoreProject(project, context) }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (
        (b.project.publishedAt?.getTime() ?? 0) -
        (a.project.publishedAt?.getTime() ?? 0)
      );
    })
    .map((entry) => entry.project);
  return diversify(scored, RANKING.maxPerCreatorPerPage);
}
