import type { Post } from '../../posts';

/**
 * Report cards are plain data: what a stamp does is a fixed set of small effects, so every
 * card works the same way and the effect line under a stamp can be written from the data.
 */

/** Which deck a card belongs to; 'shared' cards can reach any desk. */
export type Desk = Post | 'leader' | 'shared';

/** Public numbers a stamp may nudge (they show in the State of the Nation and the window). */
export type NationKey = 'tanks' | 'loyalty' | 'inflation' | 'budget' | 'realMood' | 'parade';

export interface Effect {
  /** Cash in the safe; money in leaves one trace. */
  money?: number;
  suspicion?: number;
  traces?: number;
  /** Strength added to your own coup (-2..+2 in all). */
  backing?: number;
  /** The Leader's extra coup defence (0..2 in all). */
  guard?: number;
  nation?: Partial<Record<NationKey, number>>;
  /** This card lands on your own stack `weeks` later. */
  followup?: { card: string; weeks: number };
  /** This card lands at once on the stack of whoever holds `to`. */
  send?: { to: Post | 'leader'; card: string };
  /** On a sent card: money for the player who sent it. */
  share?: number;
  /** Something that happens to another post's holder. */
  on?: { post: Post | 'leader'; file?: true; owes?: true; suspicion?: number };
}

export interface StampChoice {
  label: string;
  /** Words only, shown before the effects: "The Leader is pleased". */
  flavour?: string;
  effects: Effect;
}

export interface ReportCard {
  /** 'treasury.ballroom': unique, never shown. */
  id: string;
  desk: Desk;
  from: string;
  /** Weeks until it expires and `otherwise` happens. */
  due: number;
  /** May use {nation} {leader} {army} {police} {treasury} {propaganda} {sender}; decree cards {decree}. */
  body: string;
  /** Pencilled in the margin. */
  note?: string;
  choices: StampChoice[];
  /** The choice applied when the report expires. */
  otherwise: number;
  /** Cards that only arrive as follow-ups, from another desk or after a decree never enter a deck. */
  only?: 'drawn' | 'followup' | 'sent' | 'decree';
}
