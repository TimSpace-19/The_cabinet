import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, cardById, checkCards, deskCards, poolSize, type ReportCard } from '../src/rules/reports';

const good = (over: Partial<ReportCard> = {}): ReportCard => ({
  id: 'test.good',
  desk: 'army',
  from: 'Somebody',
  due: 4,
  body: 'A short body for {army}.',
  choices: [
    { label: 'YES', effects: { suspicion: -2 } },
    { label: 'NO', effects: {} },
  ],
  otherwise: 1,
  ...over,
});

test('the catalogue passes its own check', () => {
  assert.deepEqual(checkCards(CARDS), []);
});

test('a good card passes', () => {
  assert.deepEqual(checkCards([good()]), []);
});

const problem = (cards: ReportCard[], words: string) => {
  const found = checkCards(cards);
  assert.ok(found.some((m) => m.includes(words)), `expected "${words}" in ${JSON.stringify(found)}`);
};

test('the check finds a repeated id', () => problem([good(), good()], 'duplicate id'));

test('the check finds a follow-up to a missing card', () =>
  problem([good({ choices: [{ label: 'YES', effects: { followup: { card: 'nope', weeks: 4 } } }, { label: 'NO', effects: {} }] })], 'unknown card'));

test('the check finds a send to a missing card', () =>
  problem([good({ choices: [{ label: 'YES', effects: { send: { to: 'treasury', card: 'nope' } } }, { label: 'NO', effects: {} }] })], 'unknown card'));

test('the check finds otherwise out of range', () => problem([good({ otherwise: 2 })], 'otherwise'));

test('the check finds a body too long', () => problem([good({ body: 'x'.repeat(201) })], 'body too long'));

test('the check finds an unknown placeholder', () => problem([good({ body: 'Ask {boss}.' })], 'unknown placeholder {boss}'));

test('the check finds money too big', () =>
  problem([good({ choices: [{ label: 'YES', effects: { money: 500 } }, { label: 'NO', effects: {} }] })], 'money 500'));

test('the check finds a label too long', () =>
  problem([good({ choices: [{ label: 'THIS LABEL HAS FAR TOO MANY WORDS', effects: {} }, { label: 'NO', effects: {} }] })], 'label'));

test('the check finds too few choices', () => problem([good({ choices: [{ label: 'YES', effects: {} }] })], 'choices'));

test('the anonymous citizen card keeps its file on Propaganda', () => {
  const card = cardById('shared.anonymous');
  assert.ok(card.choices.some((c) => c.effects.on?.post === 'propaganda' && c.effects.on.file));
});

test('cardById throws on an unknown id', () => assert.throws(() => cardById('nope')));

test('desk cards are drawable only', () => {
  for (const c of deskCards('shared')) assert.ok(!c.only || c.only === 'drawn');
});

test('every desk has a pool of 70', () => {
  for (const d of ['army', 'police', 'treasury', 'propaganda', 'leader'] as const) assert.ok(poolSize(d) >= 70, d);
});

test('the check finds a follow-up chain longer than 3 cards', () => {
  const link = (id: string, next?: string): ReportCard =>
    good({ id, only: id === 'a' ? undefined : 'followup', choices: [{ label: 'GO', effects: next ? { followup: { card: next, weeks: 4 } } : {} }, { label: 'NO', effects: {} }] });
  problem([link('a', 'b'), link('b', 'c'), link('c', 'd'), link('d')], 'chain');
  assert.deepEqual(checkCards([link('a', 'b'), link('b', 'c'), link('c')]), []);
});

test('the check finds a placeholder in a flavour (flavours are not filled in)', () =>
  problem([good({ choices: [{ label: 'YES', flavour: 'Dark in {nation}', effects: {} }, { label: 'NO', effects: {} }] })], 'flavour'));

test('the check finds a stamp label line too wide for its tag', () =>
  problem([good({ choices: [{ label: 'CONGRATULATE', effects: {} }, { label: 'NO', effects: {} }] })], 'too wide'));

test('the check finds suspicion or coup support on the Leader desk (they do nothing for the Leader)', () => {
  problem([good({ desk: 'leader', choices: [{ label: 'YES', effects: { suspicion: 3 } }, { label: 'NO', effects: {} }] })], 'Leader');
  problem([good({ desk: 'leader', choices: [{ label: 'YES', effects: { backing: 1 } }, { label: 'NO', effects: {} }] })], 'Leader');
});

test('the check finds suspicion on a shared card (shared cards reach the Leader too)', () =>
  problem([good({ desk: 'shared', choices: [{ label: 'YES', effects: { suspicion: 3 } }, { label: 'NO', effects: {} }] })], 'Leader'));
