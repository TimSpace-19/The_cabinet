import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUSPICION_NOISE, readingOf, scoreOf, type World } from '../src/rules/world';
import { world } from './world-reports.test';

// p0 army, p1 police, p2 treasury, p3 propaganda, p4 the Leader.
const LEADER = 'p4';
const resolve = (w: World, plotter: string) => (w as unknown as { resolveCoup: (c: unknown) => void }).resolveCoup(w.coupOf(w.player(plotter)!));

function plot(w: World, plotter: string, answers: Record<string, 'join' | 'pretend' | 'refuse'>): void {
  for (const [id, answer] of Object.entries(answers)) {
    w.act(plotter, { t: 'invite', target: id });
    w.act(id, { t: 'answer', coupId: w.coupOf(w.player(plotter)!)!.id, answer });
  }
}

/** A coup strong enough to win against one pretender. */
function strongArmy(w: World): void {
  w.ministries.army.divisions = 3;
  w.ministries.army.loyalty = 90;
  w.ministries.police.realMood = 10;
  w.player('p0')!.backing = 2;
}

function notices(w: World): { to: string; text: string }[] {
  const got: { to: string; text: string }[] = [];
  w.onNotice = (to, text) => got.push({ to, text });
  return got;
}

// ------------------------------------------------------------ pretenders

test("a pretender's coup power goes to the Leader's defence; the plotter still sees a joiner", () => {
  const joined = world();
  plot(joined, 'p0', { p1: 'join' });
  const pretended = world();
  plot(pretended, 'p0', { p1: 'pretend' });
  const coupOf = (w: World) => w.coupOf(w.player('p0')!)!;
  const power = pretended.powerOf(pretended.player('p1')!);
  assert.equal(pretended.coupNumbers(coupOf(pretended)).defence, joined.coupNumbers(coupOf(joined)).defence + power);
  assert.equal(pretended.coupNumbers(coupOf(pretended)).strength, joined.coupNumbers(coupOf(joined)).strength - power);
  assert.deepEqual(pretended.viewFor('p0').coup!.strength, joined.viewFor('p0').coup!.strength);
});

test('a strong coup succeeds despite one pretender, who gets nothing; the new Leader learns who pretended', () => {
  const w = world();
  strongArmy(w);
  plot(w, 'p0', { p1: 'join', p2: 'pretend' });
  const got = notices(w);
  const cash = w.player('p2')!.cash;
  resolve(w, 'p0');
  assert.equal(w.player('p0')!.role, 'leader');
  assert.equal(w.player('p2')!.cash, cash);
  assert.ok(got.some((n) => n.to === 'p0' && n.text.includes('P2') && /pretend/i.test(n.text)));
});

test('a failed coup pays every pretender +200 and suspicion -20', () => {
  const w = world();
  plot(w, 'p0', { p1: 'pretend', p2: 'pretend' });
  const before = { p1: w.player('p1')!.cash, p2: w.player('p2')!.cash };
  resolve(w, 'p0');
  assert.equal(w.player(LEADER)!.role, 'leader');
  assert.equal(w.player('p1')!.cash - before.p1, 200);
  assert.equal(w.player('p2')!.cash - before.p2, 200);
  assert.equal(w.player('p1')!.suspicion, 0);
  assert.equal(w.player('p2')!.suspicion, 0);
  assert.ok(w.player('p0')!.campWeeks > 0);
});

// ------------------------------------------------------------ comrades of the revolution

test('joiners of a winning coup earn comrade weeks while that Leader rules, not in the camp', () => {
  const w = world();
  strongArmy(w);
  plot(w, 'p0', { p1: 'join', p2: 'pretend' });
  resolve(w, 'p0');
  const comrade = w.player('p1')!;
  assert.equal(comrade.comradeOf, 'p0');
  assert.equal(w.player('p2')!.comradeOf, null);
  for (let i = 0; i < 3; i++) w.tick();
  assert.equal(comrade.weeksAsComrade, 3);
  assert.equal(w.player('p2')!.weeksAsComrade, 0);
  assert.equal(w.viewFor('p1').weeksAsComrade, 3);

  w.sendToCamp(comrade, 'test', 'short', 2);
  w.tick();
  assert.equal(comrade.weeksAsComrade, 3);
  w.tick();
  w.tick();
  assert.equal(comrade.campWeeks, 0);
  assert.equal(comrade.weeksAsComrade, 4);

  // The Leader falls: the pay stops.
  w.player('p0')!.role = 'propaganda';
  w.player('p3')!.role = 'leader';
  w.tick();
  assert.equal(comrade.weeksAsComrade, 4);
});

test('a new successful coup ends the old comrades and crowns new ones', () => {
  const w = world();
  strongArmy(w);
  plot(w, 'p0', { p1: 'join' });
  resolve(w, 'p0');
  assert.equal(w.player('p1')!.comradeOf, 'p0');
  // The old Leader p4 now runs the Army and takes the palace back with p2.
  strongArmy(w);
  w.player('p4')!.backing = 2;
  plot(w, 'p4', { p2: 'join', p3: 'join' });
  resolve(w, 'p4');
  assert.equal(w.player('p4')!.role, 'leader');
  assert.equal(w.player('p1')!.comradeOf, null);
  assert.equal(w.player('p2')!.comradeOf, 'p4');
});

test('the score counts comrade weeks at 25 and treats missing ones as 0', () => {
  assert.equal(scoreOf({ swiss: 0, cash: 0, weeksAsLeader: 1, weeksAsComrade: 2 }), 100);
  assert.equal(scoreOf({ swiss: 10, cash: 0, weeksAsLeader: 0 }), 10);
});

// ------------------------------------------------------------ the Leader's readings

test('readings: calm under 40, nervous 40-69, shifty 70+, after the noise', () => {
  assert.equal(readingOf(39, 0), 'calm');
  assert.equal(readingOf(40, 0), 'nervous');
  assert.equal(readingOf(69, 0), 'nervous');
  assert.equal(readingOf(70, 0), 'shifty');
  assert.equal(readingOf(60, 10), 'shifty');
  assert.equal(readingOf(45, -10), 'calm');
});

test('the Leader sees readings, not numbers; a minister sees only their own suspicion', () => {
  const w = world();
  const leaderView = w.viewFor(LEADER);
  for (const p of leaderView.players.filter((x) => x.role !== 'leader')) {
    assert.equal(p.suspicion, undefined);
    assert.ok(['calm', 'nervous', 'shifty'].includes(p.reading!));
  }
  const mine = w.viewFor('p1');
  for (const p of mine.players) {
    assert.equal(p.reading, undefined);
    assert.equal(p.suspicion !== undefined, p.id === 'p1');
  }
});

test('the hidden noise stays within ±15 and is drawn again every 4 weeks and after the camp', () => {
  const w = world();
  const seen = new Set<number>();
  for (let i = 0; i < 40; i++) {
    w.tick();
    for (const p of w.ministers()) {
      assert.ok(Math.abs(p.noise) <= SUSPICION_NOISE);
      seen.add(p.noise);
    }
  }
  assert.ok(seen.size > 4);
  const p = w.player('p1')!;
  let redrawn = false;
  for (let i = 0; i < 20 && !redrawn; i++) {
    w.sendToCamp(p, 'test', 'short', 1);
    p.noise = 99;
    w.tick();
    redrawn = p.noise !== 99;
  }
  assert.ok(redrawn);
});
