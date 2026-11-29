/**
 * Prints one desk's report cards as Markdown, for reading and marking up:
 *   pnpm --filter @cabinet/shared exec tsx scripts/listCards.ts treasury
 * writes docs/reports/treasury.md. Follow-ups and sent cards are shown under the stamp
 * that leads to them.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { CARDS, cardById, deskCards, effectLine, type Desk, type ReportCard, type TextContext } from '../src/rules/reports';

const desk = (process.argv[2] ?? 'treasury') as Desk;
const ctx: TextContext = {
  nation: 'the Nation',
  reader: 'reader',
  holders: {},
  sender: 'the sender',
  sees: ['army', 'police', 'treasury', 'propaganda'],
  sendable: () => true,
};
const DESK_NAMES: Record<string, string> = {
  army: 'Army', police: 'Secret Police', treasury: 'Treasury', propaganda: 'Propaganda', leader: 'Great Leader', shared: 'Shared',
};
/** Placeholders shown the way a player would read them. */
const words = (s: string) => s.replace(/\{(\w+)\}/g, (_, n: string) => `[${n === 'leader' ? 'the Leader' : n === 'sender' ? 'sender' : n === 'nation' ? 'nation' : `${DESK_NAMES[n]} minister`}]`);

const lines: string[] = [];
const shown = new Set<string>();

function card(c: ReportCard, depth: number, number?: number, how?: string): void {
  shown.add(c.id);
  const pad = '  '.repeat(depth);
  const head = number ? `${number}. ` : '- ';
  lines.push(`${pad}${head}${how ? `*${how}:* ` : ''}**${words(c.from)}** · ${c.due} weeks · \`${c.id}\``);
  lines.push(`${pad}   ${words(c.body)}`);
  if (c.note) lines.push(`${pad}   _${words(c.note)}_`);
  c.choices.forEach((ch, i) => {
    const ignore = i === c.otherwise ? ' *(if ignored)*' : '';
    lines.push(`${pad}   - **${ch.label}**: ${effectLine(ch, ctx)}${ignore}`);
    const next = ch.effects.followup ? { id: ch.effects.followup.card, how: `${ch.effects.followup.weeks} weeks later` } : ch.effects.send ? { id: ch.effects.send.card, how: `sent to the ${DESK_NAMES[ch.effects.send.to]}` } : null;
    if (next) card(cardById(next.id), depth + 2, undefined, next.how);
  });
  lines.push('');
}

lines.push(`# Report cards: ${DESK_NAMES[desk]}`, '');
lines.push('Mark anything that is not funny, too strong, or too weak. "(if ignored)" is what happens when the report expires.', '');
lines.push('## Cards drawn at this desk', '');
deskCards(desk).forEach((c, i) => card(c, 0, i + 1));
const incoming = CARDS.filter((c) => c.desk === desk && c.only && !shown.has(c.id));
if (incoming.length) {
  lines.push('## Arriving from other desks', '');
  for (const c of incoming) card(c, 0);
}
const out = resolve(import.meta.dirname, `../../../docs/reports/${desk}.md`);
mkdirSync(resolve(out, '..'), { recursive: true });
writeFileSync(out, lines.join('\n'));
console.log(`${deskCards(desk).length} cards → ${out}`);
