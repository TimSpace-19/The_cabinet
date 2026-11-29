import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World, type WorldSetup } from '../src/rules/world';
import { CARDS, cardById, deskCards, type Desk, type Effect, type ReportCard } from '../src/rules/reports';
import { DEFAULT_LOOK } from '../src/look';
import type { Role } from '../src/posts';

/** A repeatable random number generator, so tests do not depend on luck. */
export function seeded(seed = 1): () => number {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function world(roles: Role[] = ['army', 'police', 'treasury', 'propaganda', 'leader'], seed = 1): World {
  const setup: WorldSetup = {
    nation: 'Kolmia',
    eraYears: 10,
    players: roles.map((role, i) => ({ id: `p${i}`, name: `P${i}`, role, look: DEFAULT_LOOK, test: false })),
  };
  return new World(setup, seeded(seed));
}

/** Gives a player a report that does exactly `effects` and stamps choice 0. */
function stampWith(w: World, id: string, effects: Effect): void {
  const p = w.player(id)!;
  p.reports = [];
  w.devPutReport(id, 'test.card');
  TEST_CARD.choices[0].effects = effects;
  w.act(id, { t: 'stamp', reportId: p.reports[0].id, choice: 0 });
}
/** A card only these tests use: its effects are set by each test. */
const TEST_CARD: ReportCard = {
  id: 'test.card', desk: 'army', only: 'sent', from: 'Test', due: 4, body: 'Test.', otherwise: 1,
  choices: [{ label: 'A', effects: {} }, { label: 'B', effects: {} }],
};
CARDS.push(TEST_CARD);

test('a new world gives everyone 3 cards of their desk or the shared deck', () => {
  const w = world();
  for (const p of w.players) {
    assert.equal(p.reports.length, 3);
    const desks: Desk[] = [...w.desksOf(p)];
    for (const r of p.reports) assert.ok(desks.includes(cardById(r.card).desk), `${p.role}: ${r.card}`);
  }
});

test('draws go through the whole deck before any card repeats, and never a third time in two rounds', () => {
  const w = world();
  const p = w.player('p0')!;
  p.seen = {};
  p.decks = {};
  const pool = w.desksOf(p).flatMap((d) => (d === 'shared' ? deskPool('shared') : deskPool(d)));
  const first = Array.from({ length: pool.length }, () => w.draw(p));
  assert.equal(new Set(first).size, pool.length);
  const second = Array.from({ length: pool.length }, () => w.draw(p));
  const count = new Map<string, number>();
  for (const id of [...first, ...second]) count.set(id, (count.get(id) ?? 0) + 1);
  assert.ok([...count.values()].every((n) => n <= 2));
});

test('follow-up and sent cards are never drawn', () => {
  const w = world();
  const p = w.player('p2')!;
  for (let i = 0; i < 140; i++) {
    const c = cardById(w.draw(p));
    assert.ok(!c.only || c.only === 'drawn', c.id);
  }
});

test('a shared card about your own post is not drawn for you', () => {
  const w = world();
  const p = w.player('p3')!; // propaganda; shared.anonymous is about propaganda
  for (let i = 0; i < 100; i++) assert.notEqual(w.draw(p), 'shared.anonymous');
});

const deskPool = (d: Desk) => deskCards(d).map((c) => c.id);

test('money in adds to the cash and leaves a trace', () => {
  const w = world();
  stampWith(w, 'p0', { money: 90 });
  const p = w.player('p0')!;
  assert.equal(p.cash, 90);
  assert.equal(p.traces, 1);
});

test('traces and nation numbers', () => {
  const w = world();
  const before = w.ministries.treasury.inflation;
  stampWith(w, 'p0', { traces: 1, nation: { inflation: 2 } });
  assert.equal(w.player('p0')!.traces, 1);
  assert.equal(w.ministries.treasury.inflation, before + 2);
});

test('backing is clamped to 2 and adds to your coup', () => {
  const w = world();
  w.act('p0', { t: 'invite', target: 'p1' });
  const coup = w.coupOf(w.player('p0')!)!;
  const base = w.coupNumbers(coup).strength;
  for (let i = 0; i < 3; i++) stampWith(w, 'p0', { backing: 1 });
  assert.equal(w.player('p0')!.backing, 2);
  assert.equal(w.coupNumbers(coup).strength, base + 2);
});

test('backing and guard reset after a coup', () => {
  const w = world();
  stampWith(w, 'p0', { backing: 1 });
  stampWith(w, 'p4', { guard: 1 });
  assert.equal(w.guard, 1);
  w.act('p0', { t: 'invite', target: 'p1' });
  w.act('p0', { t: 'countdown' });
  for (let i = 0; i < 6; i++) w.tick();
  assert.equal(w.coupOf(w.player('p0')!), undefined);
  assert.equal(w.player('p0')!.backing, 0);
  assert.equal(w.guard, 0);
});

test('guard adds to the defence', () => {
  const w = world();
  w.act('p0', { t: 'invite', target: 'p1' });
  const coup = w.coupOf(w.player('p0')!)!;
  const base = w.coupNumbers(coup).defence;
  stampWith(w, 'p4', { guard: 1 });
  assert.equal(w.coupNumbers(coup).defence, base + 1);
});

test('the camp takes your backing', () => {
  const w = world();
  stampWith(w, 'p0', { backing: 1 });
  w.sendToCamp(w.player('p0')!, 'Test.', 'short', 2);
  assert.equal(w.player('p0')!.backing, 0);
});

test('an expired report applies its otherwise choice and says so', () => {
  const w = world();
  const said: string[] = [];
  w.onNotice = (to, text) => to === 'p0' && said.push(text);
  const p = w.player('p0')!;
  p.reports = [];
  w.devPutReport('p0', 'test.card');
  TEST_CARD.choices[1].effects = { suspicion: 5 };
  const before = p.suspicion;
  p.reports[0].due = 1;
  w.tick();
  assert.equal(p.suspicion, before + 5);
  assert.ok(said.some((s) => s.includes('expired') && s.includes('suspicion +5')), said.join(' | '));
});

test('after a move to the police, new cards come from the police or shared decks', () => {
  const w = world();
  const p = w.player('p0')!;
  const held = p.reports.map((r) => r.card);
  p.role = 'police';
  w.player('p1')!.role = 'army';
  for (let i = 0; i < 20; i++) assert.ok(['police', 'shared'].includes(cardById(w.draw(p)).desk));
  assert.deepEqual(p.reports.map((r) => r.card), held);
});

test('the view fills the text and marks money stamps as shady', () => {
  const w = world();
  for (const p of w.players) {
    for (const r of w.viewFor(p.id).reports) {
      assert.ok(!r.body.includes('{'), r.body);
      const card = cardById(cardOf(w, p.id, r.id));
      r.choices.forEach((c, i) => assert.equal(c.shady, (card.choices[i].effects.money ?? 0) > 0));
    }
  }
});
const cardOf = (w: World, pid: string, rid: number) => w.player(pid)!.reports.find((r) => r.id === rid)!.card;

// ------------------------------------------------------------ follow-ups and cards between desks

const holds = (w: World, pid: string, card: string) => w.player(pid)!.reports.some((r) => r.card === card);

test('a follow-up lands when its week comes', () => {
  const w = world();
  w.player('p0')!.reports = [];
  stampWith(w, 'p0', { followup: { card: 'treasury.chandelier', weeks: 4 } });
  for (let i = 0; i < 3; i++) w.tick();
  assert.ok(!holds(w, 'p0', 'treasury.chandelier'));
  w.tick();
  assert.ok(holds(w, 'p0', 'treasury.chandelier'));
});

test('a follow-up waits for a player in the camp', () => {
  const w = world();
  stampWith(w, 'p0', { followup: { card: 'treasury.chandelier', weeks: 3 } });
  w.sendToCamp(w.player('p0')!, 'Test.', 'short', 6);
  for (let i = 0; i < 5; i++) w.tick();
  assert.ok(!holds(w, 'p0', 'treasury.chandelier'));
  for (let i = 0; i < 2; i++) w.tick();
  assert.ok(holds(w, 'p0', 'treasury.chandelier'));
});

test('a follow-up waits while the stack is full', () => {
  const w = world();
  stampWith(w, 'p0', { followup: { card: 'treasury.chandelier', weeks: 3 } });
  const p = w.player('p0')!;
  for (let i = 0; i < 9; i++) w.devPutReport('p0', 'army.medal');
  for (const r of p.reports) r.due = 50;
  for (let i = 0; i < 4; i++) w.tick();
  assert.ok(!holds(w, 'p0', 'treasury.chandelier'));
  p.reports.pop();
  w.tick();
  assert.ok(holds(w, 'p0', 'treasury.chandelier'));
});

test('a card sent to the Treasury arrives at once, with a notice', () => {
  const w = world();
  const said: string[] = [];
  w.onNotice = (to, text) => to === 'p2' && said.push(text);
  w.player('p2')!.reports = [];
  stampWith(w, 'p0', { send: { to: 'treasury', card: 'treasury.boots' } });
  const got = w.player('p2')!.reports.find((r) => r.card === 'treasury.boots');
  assert.ok(got);
  assert.equal(got.sender, 'p0');
  assert.ok(!holds(w, 'p0', 'test.card'));
  assert.ok(said.some((s) => s.includes('on your desk')), said.join(' | '));
});

test('a share pays the sender', () => {
  const w = world();
  const t = w.player('p2')!;
  t.reports = [];
  stampWith(w, 'p0', { send: { to: 'treasury', card: 'treasury.boots' } });
  const r = t.reports.find((x) => x.card === 'treasury.boots')!;
  const pad = cardById('treasury.boots').choices.findIndex((c) => c.effects.share);
  w.act('p2', { t: 'stamp', reportId: r.id, choice: pad });
  assert.equal(w.player('p0')!.cash, cardById('treasury.boots').choices[pad].effects.share);
  assert.equal(w.player('p0')!.traces, 1);
  assert.ok(t.cash > 0);
});

test('sending to your own merged desk reaches nobody, the rest still happens', () => {
  const w = world(['force', 'wealth', 'leader']);
  const said: string[] = [];
  w.onNotice = (to, text) => to === 'p0' && said.push(text);
  stampWith(w, 'p0', { suspicion: -2, send: { to: 'police', card: 'treasury.boots' } });
  assert.ok(!w.players.some((p) => p.reports.some((r) => r.card === 'treasury.boots')));
  assert.ok(said.some((s) => s.includes('Nobody at the Secret Police answers')), said.join(' | '));
  assert.equal(w.player('p0')!.suspicion, 18);
});

test('sending to a minister in the camp reaches nobody', () => {
  const w = world();
  w.sendToCamp(w.player('p2')!, 'Test.', 'short', 4);
  stampWith(w, 'p0', { send: { to: 'treasury', card: 'treasury.boots' } });
  assert.ok(!holds(w, 'p2', 'treasury.boots'));
});

test('a sent card to a full stack waits and lands later', () => {
  const w = world();
  const t = w.player('p2')!;
  for (let i = 0; i < 9; i++) w.devPutReport('p2', 'army.medal');
  for (const r of t.reports) r.due = 50;
  stampWith(w, 'p0', { send: { to: 'treasury', card: 'treasury.boots' } });
  assert.ok(!holds(w, 'p2', 'treasury.boots'));
  t.reports.pop();
  w.tick();
  assert.ok(holds(w, 'p2', 'treasury.boots'));
});
