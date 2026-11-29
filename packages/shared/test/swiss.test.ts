import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FREEZE_WEEKS, scoreOf, type World } from '../src/rules/world';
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

test('wiring cash to Zurich costs 10% and arrives a week later', () => {
  const w = quiet();
  const me = w.player('p0')!;
  me.cash = 1000;
  w.act('p0', { t: 'wire', to: 'swiss' });
  assert.equal(me.cash, 0);
  assert.equal(me.swiss, 0);
  assert.deepEqual(me.wires.map((x) => x.amount), [900]);
  weeks(w, 1);
  assert.equal(me.swiss, 900);
  assert.equal(me.wires.length, 0);
});

test('the camp takes a third of the cash in the safe, never the Swiss account', () => {
  const w = quiet();
  const me = w.player('p2')!;
  me.cash = 300;
  me.swiss = 900;
  w.sendToCamp(me, 'Test.', 'short', 4);
  assert.equal(me.cash, 200);
  assert.equal(me.swiss, 900);
});

test('one wire a week, and bringing money home is free but slow', () => {
  const w = quiet();
  const me = w.player('p0')!;
  me.swiss = 500;
  w.act('p0', { t: 'wire', to: 'cash', amount: 300 });
  w.act('p0', { t: 'wire', to: 'cash', amount: 100 });
  assert.equal(me.swiss, 200);
  assert.equal(me.cash, 0);
  weeks(w, 1);
  assert.equal(me.cash, 300);
  // Spending needs cash in the safe.
  me.cash = 50;
  w.act('p0', { t: 'deal', index: 0, target: 'p1' });
  assert.equal(me.cash, 50);
});

test('big wires reach the Treasury without a name, and a police tap with one', () => {
  const w = quiet();
  const heard: [string, string][] = [];
  w.onNotice = (to, text) => heard.push([to, text]);
  w.player('p1')!.tapping = 'p0';
  w.player('p0')!.cash = 500;
  w.act('p0', { t: 'wire', to: 'swiss' });
  assert.ok(heard.some(([to, t]) => to === 'p2' && t.includes('500 to Zurich') && t.includes('Sender unknown')));
  assert.ok(heard.some(([to, t]) => to === 'p1' && t.includes('P0')));
  assert.equal(w.viewFor('p2').bankWires?.[0].amount, 500);
  assert.equal(w.viewFor('p0').bankWires, undefined);
});

test('a greedy skim pays weekly from the budget, leaves traces and harms the ministry', () => {
  const w = quiet();
  const army = w.player('p0')!;
  const budget = w.ministries.treasury.budget;
  const loyalty = w.ministries.army.loyalty;
  w.act('p0', { t: 'skim', level: 2 });
  weeks(w, 4);
  assert.equal(army.swiss, 160);
  assert.equal(w.ministries.treasury.budget, budget - 160);
  assert.equal(w.ministries.treasury.leak, 40);
  assert.equal(army.traces, 2);
  assert.equal(w.ministries.army.loyalty, loyalty - 3);
});

test("the Leader's skim sours the real mood instead of leaving traces", () => {
  const w = quiet();
  const mood = w.ministries.police.realMood;
  w.act(LEADER, { t: 'skim', level: 1 });
  weeks(w, 4);
  assert.equal(w.player(LEADER)!.swiss, 60);
  assert.equal(w.player(LEADER)!.traces, 0);
  assert.equal(w.ministries.police.realMood, mood - 1);
});

test('the Leader freezes a corrupt account: takes 20%, no wires for 12 weeks', () => {
  const w = quiet();
  w.capital = 20;
  const t = w.player('p0')!;
  t.traces = 3;
  t.swiss = 1000;
  w.act(LEADER, { t: 'order', name: 'FREEZE AN ACCOUNT', target: 'p0' });
  assert.equal(t.swiss, 800);
  assert.equal(w.player(LEADER)!.swiss, 200);
  assert.equal(t.frozenWeeks, FREEZE_WEEKS);
  w.act('p0', { t: 'wire', to: 'cash', amount: 100 });
  assert.equal(t.swiss, 800);
});

test('a clean minister cannot be frozen', () => {
  const w = quiet();
  w.capital = 20;
  const t = w.player('p1')!;
  t.traces = 2;
  t.swiss = 1000;
  w.act(LEADER, { t: 'order', name: 'FREEZE AN ACCOUNT', target: 'p1' });
  assert.equal(t.swiss, 1000);
  assert.equal(t.frozenWeeks, 0);
  assert.equal(w.capital, 14);
});

test('only the Swiss account and debts count; wires on the way land before the count', () => {
  assert.equal(scoreOf({ swiss: 500, cash: 900, weeksAsLeader: 2 }), 600);
  assert.equal(scoreOf({ swiss: 500, cash: -80, weeksAsLeader: 0 }), 420);
  const w = quiet();
  w.totalWeeks = 2;
  w.player('p3')!.cash = 1000;
  weeks(w, 1);
  w.act('p3', { t: 'wire', to: 'swiss' });
  weeks(w, 1);
  assert.equal(w.over, true);
  const score = w.viewFor('p3').scores!.find((s) => s.id === 'p3')!;
  assert.equal(score.swiss, 900);
  assert.equal(score.score, 900);
});
