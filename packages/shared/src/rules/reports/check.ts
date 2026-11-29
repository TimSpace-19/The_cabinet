import { STAMP_LINE, lineWidth, stampLines } from './text';
import type { Effect, NationKey, ReportCard } from './types';

/** Placeholders a card may use. */
export const PLACEHOLDERS = ['nation', 'leader', 'army', 'police', 'treasury', 'propaganda', 'sender', 'decree'] as const;

/** Biggest size of each effect (absolute), from the design: reports never decide the game. */
const LIMITS = { money: [40, 150], share: [40, 150], suspicion: [2, 8], traces: [1, 1], backing: [1, 1], guard: [1, 1] } as const;
const NATION_LIMITS: Record<NationKey, number> = { tanks: 20, loyalty: 5, inflation: 3, budget: 400, realMood: 5, parade: 10 };
const OTHER_SUSPICION = 10;
const MAX_BODY = 200, MAX_NOTE = 90, MAX_LABEL = 20, MAX_LABEL_WORDS = 4;
/** A placeholder counts as this many letters when measuring text. */
const PLACEHOLDER_LENGTH = 12;

/** A decree title can be 40 letters (DECREE_LETTERS). */
const DECREE_LENGTH = 40;

const measured = (s: string) => s.replace(/\{decree\}/g, 'x'.repeat(DECREE_LENGTH)).replace(/\{\w+\}/g, 'x'.repeat(PLACEHOLDER_LENGTH)).length;

/** Everything wrong with a set of cards, one message per problem (empty when all is well). */
export function checkCards(cards: ReportCard[]): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const c of cards) {
    if (ids.has(c.id)) out.push(`${c.id}: duplicate id`);
    ids.add(c.id);
  }
  for (const c of cards) {
    const at = (m: string) => out.push(`${c.id}: ${m}`);
    if (c.choices.length < 2 || c.choices.length > 3) at(`needs 2 or 3 choices, has ${c.choices.length}`);
    if (!Number.isInteger(c.otherwise) || c.otherwise < 0 || c.otherwise >= c.choices.length) at(`otherwise ${c.otherwise} is not a choice`);
    if (c.due < 3 || c.due > 8) at(`due ${c.due} is outside 3-8`);
    if (measured(c.body) > MAX_BODY) at(`body too long (${measured(c.body)})`);
    if (c.note && measured(c.note) > MAX_NOTE) at(`note too long (${measured(c.note)})`);
    for (const text of [c.body, c.note ?? '', c.from]) {
      for (const [, name] of text.matchAll(/\{(\w+)\}/g)) {
        if (!(PLACEHOLDERS as readonly string[]).includes(name)) at(`unknown placeholder {${name}}`);
      }
    }
    if (c.body.includes('{sender}') && c.only !== 'sent') at('{sender} only works on sent cards');
    if ([c.body, c.note ?? '', c.from].some((t) => t.includes('{decree}')) !== (c.only === 'decree')) at('{decree} belongs on decree cards, and decree cards need it');
    if (c.only === 'decree' && (c.desk === 'leader' || c.desk === 'shared')) at('decree cards go to a ministry desk');
    for (const ch of c.choices) {
      if (ch.label.length > MAX_LABEL || ch.label.split(' ').length > MAX_LABEL_WORDS) at(`label "${ch.label}" is too long`);
      if (stampLines(ch.label).some((l) => lineWidth(l) > STAMP_LINE)) at(`label "${ch.label}" is too wide for its tag`);
      if (ch.flavour?.includes('{')) at(`${ch.label}: a flavour cannot use placeholders`);
      checkEffect(ch.effects, ids, (m) => at(`${ch.label}: ${m}`));
      if (ch.effects.share != null && c.only !== 'sent') at(`${ch.label}: share only works on sent cards`);
      if ((c.desk === 'leader' || c.desk === 'shared') && (ch.effects.suspicion != null || ch.effects.backing != null)) at(`${ch.label}: suspicion and coup support do nothing for the Leader`);
      if (ch.effects.guard != null && c.desk !== 'leader') at(`${ch.label}: guard only works on the Leader's desk`);
    }
  }
  // Follow-up and sent-card chains stay short: at most 3 cards from first to last.
  const byId = new Map(cards.map((c) => [c.id, c]));
  const next = (c: ReportCard) => c.choices.flatMap((ch) => [ch.effects.followup?.card, ch.effects.send?.card]).filter((x): x is string => !!x && byId.has(x));
  const longest = (id: string, seen: Set<string>): number => {
    if (seen.has(id)) return Infinity;
    const after = next(byId.get(id)!).map((n) => longest(n, new Set([...seen, id])));
    return 1 + Math.max(0, ...after);
  };
  for (const c of cards) if (!c.only || c.only === 'drawn') {
    if (longest(c.id, new Set()) > 3) out.push(`${c.id}: its chain of follow-ups is longer than 3 cards`);
  }
  return out;
}

function checkEffect(e: Effect, ids: Set<string>, at: (m: string) => void): void {
  for (const [key, [lo, hi]] of Object.entries(LIMITS)) {
    const v = e[key as keyof typeof LIMITS];
    if (v == null) continue;
    if (v === 0 || Math.abs(v) < lo || Math.abs(v) > hi) at(`${key} ${v} is outside ${lo}-${hi}`);
  }
  if (e.traces != null && e.traces < 0) at('traces cannot go down');
  if (e.guard != null && e.guard < 0) at('guard cannot go down');
  for (const [key, v] of Object.entries(e.nation ?? {})) {
    if (!v || Math.abs(v) > NATION_LIMITS[key as NationKey]) at(`${key} ${v} is outside ±${NATION_LIMITS[key as NationKey]}`);
  }
  if (e.on?.suspicion != null && (e.on.suspicion === 0 || Math.abs(e.on.suspicion) > OTHER_SUSPICION)) at(`on.suspicion ${e.on.suspicion} is outside ±${OTHER_SUSPICION}`);
  if (e.followup && !ids.has(e.followup.card)) at(`unknown card ${e.followup.card}`);
  if (e.followup && (e.followup.weeks < 3 || e.followup.weeks > 12)) at(`follow-up after ${e.followup.weeks} weeks is outside 3-12`);
  if (e.send && !ids.has(e.send.card)) at(`unknown card ${e.send.card}`);
}
