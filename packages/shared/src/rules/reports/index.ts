import type { Post } from '../../posts';
import { ARMY } from './army';
import { DECREE_CARDS } from './decree';
import { EXTRA } from './extra';
import { LEADER } from './leader';
import { POLICE } from './police';
import { PROPAGANDA } from './propaganda';
import { SHARED } from './shared';
import { TREASURY } from './treasury';
import type { Desk, ReportCard } from './types';

export * from './types';
export { checkCards, PLACEHOLDERS } from './check';
export * from './text';

/** Every report card: the five desks, the shared deck, and the follow-ups and sent cards. */
export const CARDS: ReportCard[] = [...ARMY, ...POLICE, ...TREASURY, ...PROPAGANDA, ...LEADER, ...SHARED, ...EXTRA, ...DECREE_CARDS];

const BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export function cardById(id: string): ReportCard {
  const card = BY_ID.get(id) ?? CARDS.find((c) => c.id === id);
  if (!card) throw new Error(`No report card "${id}"`);
  return card;
}

/** The cards that can be drawn from a desk's deck (follow-ups and sent cards never are). */
export function deskCards(desk: Desk): ReportCard[] {
  return CARDS.filter((c) => c.desk === desk && (!c.only || c.only === 'drawn'));
}

/** How many different cards a player at this desk draws from. */
export function poolSize(desk: Post | 'leader'): number {
  return deskCards(desk).length + deskCards('shared').length;
}
