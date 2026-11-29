import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MANAGEMENT } from '../src/rules/actions';
import type { World } from '../src/rules/world';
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

test('a successful coup loots the palace: all cash in the safe, a quarter of the Swiss account, split between joiners', () => {
  const w = world();
  const old = w.player(LEADER)!;
  old.cash = 1000;
  old.swiss = 400;
  plot(w, 'p0', { p1: 'join', p2: 'join' });
  const before = { p0: w.player('p0')!.cash, p1: w.player('p1')!.cash, p2: w.player('p2')!.cash };
  resolve(w, 'p0');
  assert.equal(w.player('p0')!.role, 'leader');
  // 1000 in the safe + 100 of the 400 in Zurich.
  assert.equal(old.cash, 0);
  assert.equal(old.swiss, 300);
  assert.equal(w.player('p1')!.cash - before.p1, 550);
  assert.equal(w.player('p2')!.cash - before.p2, 550);
  assert.equal(w.player('p0')!.cash, before.p0);
});

test('with no joiners the new Leader takes the whole loot', () => {
  const w = world();
  w.player(LEADER)!.cash = 500;
  w.ministries.army.divisions = 3;
  w.ministries.army.loyalty = 90;
  w.ministries.police.realMood = 10;
  w.player('p0')!.backing = 2;
  // A coup needs an invitation to exist; the invited minister refuses.
  plot(w, 'p0', { p1: 'refuse' });
  resolve(w, 'p0');
  assert.equal(w.player('p0')!.role, 'leader');
  assert.equal(w.player('p0')!.cash, 500);
});

test('the plotter sees a pretender like a joiner', () => {
  const w = world();
  plot(w, 'p0', { p1: 'join' });
  const withJoiner = w.viewFor('p0').coup!.strength;
  const w2 = world();
  plot(w2, 'p0', { p1: 'pretend' });
  assert.equal(w2.viewFor('p0').coup!.strength, withJoiner);
});

test('real mood sets the coup bonus, army loyalty the tanks', () => {
  const w = world();
  w.ministries.police.realMood = 20;
  assert.equal(w.moodBonus(), 2);
  w.ministries.police.realMood = 50;
  assert.equal(w.moodBonus(), 1);
  w.ministries.police.realMood = 70;
  assert.equal(w.moodBonus(), 0);
  const army = w.player('p0')!;
  w.ministries.army.loyalty = 30;
  assert.equal(w.powerOf(army), 2);
  w.ministries.army.loyalty = 85;
  assert.equal(w.powerOf(army), 4);
});

test('bread queues lower the real mood every 4 weeks', () => {
  const w = world();
  w.ministries.treasury.inflation = 20;
  const mood = w.ministries.police.realMood;
  for (let i = 0; i < 4; i++) w.tick();
  assert.equal(w.ministries.police.realMood, mood - 2);
});

test('a blackmailed minister cannot refuse or report', () => {
  const w = world();
  w.player('p0')!.favours.p1 = 'forced';
  w.act('p0', { t: 'invite', target: 'p1' });
  const id = w.coupOf(w.player('p0')!)!.id;
  w.act('p1', { t: 'answer', coupId: id, answer: 'refuse' });
  w.act('p1', { t: 'answer', coupId: id, answer: 'report' });
  assert.equal(w.viewFor('p1').invitations[0].favour, 'forced');
  w.act('p1', { t: 'answer', coupId: id, answer: 'join' });
  assert.equal(w.viewFor('p0').coup!.answers.p1, 'joins');
  assert.equal(w.player('p0')!.favours.p1, undefined);
});

test('refusing someone you owe pays them back', () => {
  const w = world();
  w.player('p0')!.favours.p1 = 'owes';
  w.player('p1')!.cash = 400;
  w.act('p0', { t: 'invite', target: 'p1' });
  w.act('p1', { t: 'answer', coupId: w.coupOf(w.player('p0')!)!.id, answer: 'refuse' });
  assert.equal(w.player('p1')!.cash, 250);
  assert.equal(w.player('p0')!.cash, 150);
  assert.equal(w.player('p0')!.favours.p1, undefined);
});

test('calm-down buttons fade when repeated', () => {
  const w = world();
  const army = w.player('p0')!;
  const parade = MANAGEMENT.army.actions.findIndex((a) => a.name === 'Rehearse the parade');
  const drops: number[] = [];
  for (let i = 0; i < 4; i++) {
    army.suspicion = 50;
    w.act('p0', { t: 'manage', post: 'army', index: parade });
    drops.push(50 - army.suspicion);
    w.tick();
  }
  assert.deepEqual(drops, [6, 3, 2, 1]);
});

