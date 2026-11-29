import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FREEZE_SHARE, type World } from '../src/rules/world';
import { world } from './world-reports.test';

// p0 army, p1 police, p2 treasury, p3 propaganda, p4 the Leader.
const LEADER = 'p4';

/** A world with empty desks, so no report expires into the numbers under test. */
function quiet(): World {
  const w = world();
  for (const p of w.players) p.reports = [];
  return w;
}

function weeks(w: World, n: number): void {
  for (let i = 0; i < n; i++) {
    for (const p of w.players) p.reports = [];
    w.tick();
  }
}

/** Plenty of capital and budget, so orders and skims are never refused for lack of money. */
function rich(w: World): void {
  w.capital = 100;
  w.ministries.treasury.budget = 100000;
}

test('a minister\'s skim is counted as at risk, and shown in their view', () => {
  const w = quiet();
  rich(w);
  const me = w.player('p0')!;
  w.act('p0', { t: 'skim', level: 2 });
  weeks(w, 4);
  assert.ok(me.skimmed > 0);
  assert.equal(me.skimmed, me.swiss);
  assert.equal(w.viewFor('p0').skimmed, me.skimmed);
});

test('an audit that catches you takes the skim back from Zurich to the Leader', () => {
  const w = quiet();
  rich(w);
  const me = w.player('p0')!;
  const leader = w.player(LEADER)!;
  me.swiss = 1000;
  me.skimmed = 300;
  me.traces = 5;
  const before = leader.swiss;
  w.act(LEADER, { t: 'order', name: 'AUDIT A MINISTER', target: 'p0' });
  assert.ok(me.campWeeks > 0);
  assert.equal(me.swiss, 700);
  assert.equal(me.skimmed, 0);
  assert.equal(leader.swiss, before + 300);
  assert.match(me.campReason, /300 taken back from Zurich/);
  assert.match(me.campReason, /The rest of your Swiss account is safe/);
});

test('the claw-back never takes more than is left in Zurich', () => {
  const w = quiet();
  rich(w);
  const me = w.player('p0')!;
  me.swiss = 100;
  me.skimmed = 300;
  me.traces = 5;
  w.act(LEADER, { t: 'order', name: 'AUDIT A MINISTER', target: 'p0' });
  assert.equal(me.swiss, 0);
  assert.equal(me.skimmed, 0);
});

test('a clean audit closes the books: earlier skims are safe', () => {
  const w = quiet();
  rich(w);
  const me = w.player('p0')!;
  me.swiss = 1000;
  me.skimmed = 300;
  me.traces = 1;
  w.act(LEADER, { t: 'order', name: 'AUDIT A MINISTER', target: 'p0' });
  assert.equal(me.campWeeks, 0);
  assert.equal(me.swiss, 1000);
  assert.equal(me.skimmed, 0);
});

test('a freeze takes the skim back, then 20% of what is left', () => {
  const w = quiet();
  rich(w);
  const me = w.player('p0')!;
  const leader = w.player(LEADER)!;
  me.swiss = 1000;
  me.skimmed = 500;
  me.traces = 3;
  const before = leader.swiss;
  w.act(LEADER, { t: 'order', name: 'FREEZE AN ACCOUNT', target: 'p0' });
  const rest = Math.round(500 * FREEZE_SHARE);
  assert.equal(me.swiss, 500 - rest);
  assert.equal(leader.swiss, before + 500 + rest);
  assert.equal(me.skimmed, 0);
});

test('a purge is not an audit: the skim stays at risk', () => {
  const w = quiet();
  rich(w);
  const me = w.player('p0')!;
  me.swiss = 1000;
  me.skimmed = 300;
  w.act(LEADER, { t: 'order', name: 'PURGE', target: 'p0' });
  assert.ok(me.campWeeks > 0);
  assert.equal(me.swiss, 1000);
  assert.equal(me.skimmed, 300);
});

test('the Leader\'s own skim is never counted as at risk', () => {
  const w = quiet();
  rich(w);
  const leader = w.player(LEADER)!;
  w.act(LEADER, { t: 'skim', level: 2 });
  weeks(w, 4);
  assert.ok(leader.swiss > 0);
  assert.equal(leader.skimmed, 0);
});
