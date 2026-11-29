import type { LeaderLook } from '../look';
import type { Post, Role } from '../posts';

/**
 * What one player is allowed to see of the game. The server sends each player their own
 * view after every change; nothing secret about anyone else is ever in it.
 */

/** A report as one player sees it: placeholders filled, effects already put into words. */
export interface Report {
  id: number;
  number: number;
  from: string;
  due: number;
  body: string;
  note?: string;
  choices: { label: string; effect: string; shady: boolean }[];
  /** The player who sent it from another desk. */
  sender?: string;
}

export interface LedgerEntry {
  week: number;
  what: string;
  amount: number;
  /** In or out of the Swiss account (otherwise the safe at home). */
  swiss?: boolean;
}

export interface MedalView {
  to: string;
  name: string;
  /** Index into MEDAL_RANKS. */
  rank: number;
  week: number;
}

export interface WireView {
  amount: number;
  to: 'swiss' | 'cash';
  week: number;
}

export interface ChatMessage {
  /** A player id, or 'sys' for things that happen on the line (clicks, crackles). */
  from: string;
  text: string;
}

export interface LineView {
  id: string;
  /** Shown on the phone: CABINET LINE, the other player's name, "BIRTHDAY PARTY"... */
  name: string;
  kind: 'cabinet' | 'private' | 'group' | 'tap';
  messages: ChatMessage[];
  unread: number;
  /** Lines you can only listen to (taps). */
  readOnly: boolean;
}

/** How an invited minister answered. Pretend looks like join to the plotter; report like refuse. */
export type Answer = 'invited' | 'join' | 'refuse' | 'pretend' | 'report';
/** What the plotter sees of an answer. */
export type SeenAnswer = 'invited' | 'joins' | 'refused';

export interface CoupView {
  id: string;
  instigator: string;
  /** Answers as the plotter sees them (pretenders look like joiners). */
  answers: Record<string, SeenAnswer>;
  weeks: number | null;
  /** Shown only to the plotter. */
  strength?: number;
  defence?: number;
}

export interface Invitation {
  coupId: string;
  from: string;
  weeks: number | null;
  /** You owe the plotter (refusing pays them back) or they blackmail you (you cannot refuse). */
  favour?: 'owes' | 'forced';
}

export interface OtherPlayer {
  id: string;
  name: string;
  role: Role;
  look: LeaderLook;
  connected: boolean;
  test: boolean;
  inCamp: boolean;
  /** Only your own. */
  suspicion?: number;
  /** Only the Great Leader sees this: the informants' guess at a minister's suspicion (can be wrong). */
  reading?: Reading;
}

/** CALM under 40, NERVOUS 40-69, SHIFTY 70+, after the informants' error. */
export type Reading = 'calm' | 'nervous' | 'shifty';

export interface MinistryStats {
  army: { tanks: number; loyalty: number; divisions: number; parade: number };
  police: { files: number; realMood: number };
  /** `leak`: what skims took from the budget last week (nobody knows whose). */
  treasury: { budget: number; inflation: number; leak: number };
  propaganda: { mood: number; election: number; headline: string };
}

export interface News {
  id: number;
  kind: 'coup' | 'failed' | 'decrees';
  headline: string;
  /** The player the story is about: the new Leader, the failed plotter, or the Leader who decreed. */
  about: string;
  /** Decrees paper only: the decree titles printed (empty: the Leader had nothing to add). */
  decrees?: string[];
  /** Decrees paper only: how the ministers took the previous decrees (if anyone reacted). */
  applause?: { applaud: number; grumble: number };
}

export interface FinalScore {
  id: string;
  name: string;
  swiss: number;
  cash: number;
  weeksAsLeader: number;
  weeksAsComrade: number;
  score: number;
}

export interface PlayerView {
  me: string;
  nation: string;
  week: number;
  totalWeeks: number;
  paused: boolean;
  over: boolean;
  players: OtherPlayer[];

  /** Cash in the safe at home (negative: a debt). */
  cash: number;
  /** The Swiss account: the money that counts at the end. */
  swiss: number;
  /** Money on its way to Zurich or home. */
  wires: WireView[];
  /** Your weekly skim level (index into SKIM_LEVELS). */
  skim: number;
  /** Skimmed since your last audit: what an audit or freeze that catches you takes back. */
  skimmed: number;
  frozenWeeks: number;
  /** Every medal worn right now (public). */
  medals: MedalView[];
  /** Cash + Swiss + on the way. */
  wealth: number;
  /** Treasury only: big wires the central bank noticed, newest first (sender unknown). */
  bankWires?: WireView[];
  traces: number;
  suspicion: number;
  campWeeks: number;
  campReason: string;
  /** Ore dug in the camp mine and the ore that sets you free (0 outside the camp). */
  ore: number;
  quota: number;
  weeksAsLeader: number;
  /** Weeks paid as a comrade of the revolution (25 each). */
  weeksAsComrade: number;
  log: LedgerEntry[];
  reports: Report[];
  favours: Record<string, 'owes' | 'forced'>;
  files: string[];
  /** Player id the Secret Police is listening to, if that is you. */
  tapping: string | null;

  /** What anyone can see from a window: the square is public, the numbers behind it are not. */
  square: { queue: boolean; parade: boolean; tanks: boolean };
  /** The week the last successful coup happened (-1: none yet). */
  lastCoupWeek: number;
  /** The latest front pages (oldest first, at most 3): every player sees each once on the desk. */
  papers: News[];
  /** The figures everyone is told. */
  official: MinistryStats['propaganda'];
  /** The real figures of your own posts (and most of them for the Leader). */
  ministries: Partial<MinistryStats>;
  /** Posts whose classified numbers you may see. */
  sees: Post[];

  /** Ministers only: whether you may still applaud or grumble at the latest decrees. */
  canReact?: boolean;

  /** Coup strength your stamps have won you (-2..+2). */
  backing: number;

  /** Great Leader only. */
  capital?: number;
  /** Extra coup defence the Leader's stamps have won (0..2). */
  guard?: number;
  orderCosts?: Record<string, number>;
  oathWeeks?: number;
  /** This half year's decrees, waiting to be printed. */
  draftDecrees?: string[];

  lines: LineView[];
  /** Actions you must wait for, by key ('manage:army:2', 'deal:0', 'mirror'): weeks left. */
  waits: Record<string, number>;
  coup: CoupView | null;
  invitations: Invitation[];
  /** Coups you said yes to (or pretended to), by their plotter. */
  inCoups: { coupId: string; instigator: string; weeks: number | null; pretending: boolean }[];

  scores?: FinalScore[];
  /** The secrets, revealed when the era ends. */
  secrets?: string[];
  /** Every decree printed this era, revealed when it ends. */
  decreeLog?: { leader: string; title: string; week: number }[];
}

/** Everything a player can ask the server to do. */
export type GameAction =
  | { t: 'stamp'; reportId: number; choice: number }
  | { t: 'manage'; post: Post; index: number; target?: string }
  | { t: 'deal'; index: number; target?: string }
  | { t: 'order'; name: string; target?: string; target2?: string; months?: 1 | 2 }
  | { t: 'say'; line: string; text: string }
  | { t: 'read'; line: string }
  | { t: 'invite'; target: string }
  | { t: 'answer'; coupId: string; answer: 'join' | 'refuse' | 'pretend' | 'report' }
  | { t: 'countdown' }
  | { t: 'callOff' }
  | { t: 'mirror' }
  | { t: 'wire'; to: 'swiss' | 'cash'; amount?: number }
  | { t: 'skim'; level: number }
  | { t: 'medal'; target: string; rank: number; name: string }
  | { t: 'decree'; title: string }
  | { t: 'undecree'; index: number }
  | { t: 'react'; applaud: boolean }
  | { t: 'pause'; on: boolean }
  | { t: 'dig' };
