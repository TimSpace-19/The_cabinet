/** The four ministries of version 1 (6-10 players add more later). */
export type Post = 'army' | 'police' | 'treasury' | 'propaganda';

/**
 * What a minister runs: one post, or two merged ones when there are few players
 * (Force = Army + Secret Police, Wealth = Treasury + Propaganda).
 */
export type Ministry = Post | 'force' | 'wealth';

/** Every seat at the table: a ministry, or the Great Leader. */
export type Role = Ministry | 'leader';

export const MINISTRY_POSTS: Record<Ministry, Post[]> = {
  army: ['army'],
  police: ['police'],
  treasury: ['treasury'],
  propaganda: ['propaganda'],
  force: ['army', 'police'],
  wealth: ['treasury', 'propaganda'],
};

export const MINISTRY_NAMES: Record<Ministry, string> = {
  army: 'Army',
  police: 'Secret Police',
  treasury: 'Treasury',
  propaganda: 'Propaganda',
  force: 'Force',
  wealth: 'Wealth',
};

export const MIN_PLAYERS = 3;
/** Version 1 is built and balanced for 3-5 players. */
export const MAX_PLAYERS = 5;

/** The ministries handed out besides the Leader, by number of players (DESIGN.md). */
export function ministriesFor(players: number): Ministry[] {
  if (players <= 3) return ['force', 'wealth'];
  if (players === 4) return ['army', 'police', 'wealth'];
  return ['army', 'police', 'treasury', 'propaganda'];
}

export const NATIONS = [
  "People's Republic of Kolmia",
  'Glorious Empire of Vostrania',
  'United Provinces of Zemblaria',
  'Most Democratic Republic of Ostrovia',
  'Eternal Sultanate of Grand Pevnia',
];

export const ERA_YEARS = [3, 6, 10] as const;
export type EraYears = (typeof ERA_YEARS)[number];
