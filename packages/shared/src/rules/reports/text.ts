import type { Post } from '../../posts';
import { POSTS } from '../content';
import type { NationKey, StampChoice } from './types';

/** What a card's words need to know about the table and the reader. */
export interface TextContext {
  nation: string;
  /** The id of the player reading the card. */
  reader: string;
  leader?: { id: string; name: string };
  /** Who holds each post now (merged ministries hold both of theirs). */
  holders: Partial<Record<Post, { id: string; name: string }>>;
  /** The decree a decree card is about. */
  decree?: string;
  /** The name of the player who sent this card, for sent cards. */
  sender?: string;
  /** Posts whose numbers the reader may see. */
  sees: Post[];
  /** Whether a card sent to this desk would arrive. */
  sendable: (to: Post | 'leader') => boolean;
}

const NATION_WORDS: Record<NationKey, { words: string; post: Post }> = {
  tanks: { words: 'tanks', post: 'army' },
  loyalty: { words: 'army loyalty', post: 'army' },
  parade: { words: 'parade readiness', post: 'army' },
  inflation: { words: 'inflation', post: 'treasury' },
  budget: { words: 'state budget', post: 'treasury' },
  realMood: { words: 'the real mood', post: 'police' },
};

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const deskName = (to: Post | 'leader') => (to === 'leader' ? 'Great Leader' : POSTS[to].name);

/** A card's text with its placeholders filled for this reader. */
export function fillText(text: string, ctx: TextContext): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) => {
    if (name === 'nation') return ctx.nation;
    if (name === 'sender') return ctx.sender ?? 'someone';
    if (name === 'decree') return ctx.decree ?? 'the latest decree';
    if (name === 'leader') return !ctx.leader ? 'the Great Leader' : ctx.leader.id === ctx.reader ? 'you' : ctx.leader.name;
    if (name in POSTS) {
      const holder = ctx.holders[name as Post];
      if (!holder) return `the ${POSTS[name as Post].title}`;
      return holder.id === ctx.reader ? 'you' : holder.name;
    }
    return all;
  });
}

/** What a stamp does, in words: "The Leader is pleased · suspicion -3 · it comes back". */
export function effectLine(choice: StampChoice, ctx: TextContext): string {
  const e = choice.effects;
  const parts: string[] = [];
  if (choice.flavour) parts.push(choice.flavour);
  if (e.money) parts.push(e.money > 0 ? `+${e.money} to your ledger · a trace` : `${e.money} from your ledger`);
  if (e.share) parts.push(`+${e.share} for ${ctx.sender ?? 'the sender'} · a trace`);
  if (e.suspicion) parts.push(`suspicion ${signed(e.suspicion)}`);
  if (e.traces) parts.push(e.traces === 1 ? 'a trace' : `${e.traces} traces`);
  if (e.backing) parts.push(`support for your coup ${signed(e.backing)}`);
  if (e.guard) parts.push(`your defence ${signed(e.guard)}`);
  for (const [key, n] of Object.entries(e.nation ?? {})) {
    const { words, post } = NATION_WORDS[key as NationKey];
    parts.push(ctx.sees.includes(post) ? `${words} ${signed(n!)}` : `${words} changes`);
  }
  if (e.on) {
    const who = e.on.post === 'leader' ? 'the Leader' : POSTS[e.on.post].name;
    if (e.on.suspicion) parts.push(`suspicion of ${who} ${signed(e.on.suspicion)}`);
    if (e.on.file) parts.push(`a file on ${who}`);
    if (e.on.owes) parts.push(`${who} owes you a favour`);
  }
  if (e.send) parts.push(ctx.sendable(e.send.to) ? `goes to the ${deskName(e.send.to)}` : `Nobody at the ${deskName(e.send.to)} answers`);
  if (e.followup) parts.push('it comes back');
  return parts.length ? parts.join(' · ') : 'Nothing happens';
}

/** The widest line a stamp's name tag holds, in letters (narrow characters count half). */
export const STAMP_LINE = 9.5;

/** How wide a tag line is, in letters: spaces, I and punctuation are about half a letter. */
export function lineWidth(line: string): number {
  return [...line].reduce((w, ch) => w + (/[ I1.,'"!?:;-]/.test(ch) ? 0.5 : 1), 0);
}

/** A stamp label on its name tag: one line, or two lines split as evenly as possible. */
export function stampLines(label: string): string[] {
  const words = label.split(' ');
  if (words.length === 1) return [label];
  let best: string[] = [];
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    if (!best.length || Math.max(...pair.map((l) => l.length)) < Math.max(...best.map((l) => l.length))) best = pair;
  }
  return best;
}
