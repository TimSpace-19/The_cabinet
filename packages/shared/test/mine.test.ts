import { test } from 'node:test';
import assert from 'node:assert/strict';
import { botsAct } from '../src/rules/bots';
import { CAMP_SENTENCES, type World } from '../src/rules/world';
import { world } from './world-reports.test';

// p0 army, p1 police, p2 treasury, p3 propaganda, p4 the Leader.
const LEADER = 'p4';
const sentence = (w: World, id: string) => ({ ore: w.player(id)!.quota, weeks: w.player(id)!.campWeeks });

function notices(w: World): { to: string; text: string }[] {
  const got: { to: string; text: string }[] = [];
  w.onNotice = (to, text) => got.push({ to, text });
  return got;
}

test('the sentences: short is 50 ore or 24 weeks, harsh 80 ore or 48 weeks', () => {
  assert.deepEqual(CAMP_SENTENCES.short, { ore: 50, weeks: 24 });
  assert.deepEqual(CAMP_SENTENCES.harsh, { ore: 80, weeks: 48 });
});

test("the Leader's audit and the 1-month purge are short, the 2-month purge harsh", () => {
  const w = world();
  w.capital = 50;
  w.player('p0')!.traces = 5;
  w.act(LEADER, { t: 'order', name: 'AUDIT A MINISTER', target: 'p0' });
  assert.deepEqual(sentence(w, 'p0'), CAMP_SENTENCES.short);
  w.act(LEADER, { t: 'order', name: 'PURGE', target: 'p1', months: 1 });
  assert.deepEqual(sentence(w, 'p1'), CAMP_SENTENCES.short);
  w.act(LEADER, { t: 'order', name: 'PURGE', target: 'p2', months: 2 });
  assert.deepEqual(sentence(w, 'p2'), CAMP_SENTENCES.harsh);
});

test('the purge at 85% suspicion and a failed coup are harsh', () => {
  const w = world();
  w.player('p3')!.suspicion = 90;
  w.tick();
  assert.deepEqual(sentence(w, 'p3'), CAMP_SENTENCES.harsh);
  // A coup that is too weak to win.
  w.ministries.police.realMood = 90;
  w.ministries.army.divisions = 0;
  w.act('p0', { t: 'invite', target: 'p1' });
  w.act('p1', { t: 'answer', coupId: w.coupOf(w.player('p0')!)!.id, answer: 'join' });
  (w as unknown as { resolveCoup: (c: unknown) => void }).resolveCoup(w.coupOf(w.player('p0')!));
  assert.deepEqual(sentence(w, 'p0'), CAMP_SENTENCES.harsh);
  assert.deepEqual(sentence(w, 'p1'), CAMP_SENTENCES.harsh);
});

test('digging the quota frees you at once', () => {
  const w = world();
  const p = w.player('p0')!;
  const got = notices(w);
  w.sendToCamp(p, 'Test.', 'short');
  for (let i = 0; i < 49; i++) w.act('p0', { t: 'dig' });
  assert.equal(p.ore, 49);
  assert.ok(p.campWeeks > 0);
  assert.equal(w.viewFor('p0').ore, 49);
  assert.equal(w.viewFor('p0').quota, 50);
  w.act('p0', { t: 'dig' });
  assert.equal(p.campWeeks, 0);
  assert.equal(p.suspicion, 30);
  assert.ok(got.some((n) => n.to === 'p0' && /dug your way out/i.test(n.text)));
  // A late dig after release changes nothing.
  w.act('p0', { t: 'dig' });
  assert.equal(p.ore, 0);
  assert.equal(p.campWeeks, 0);
});

test('without the quota the guards let you go when the time is up', () => {
  const w = world();
  const p = w.player('p0')!;
  const got = notices(w);
  w.sendToCamp(p, 'Test.', 'short', 3);
  for (let i = 0; i < 10; i++) w.act('p0', { t: 'dig' });
  for (let i = 0; i < 3; i++) w.tick();
  assert.equal(p.campWeeks, 0);
  assert.equal(p.ore, 0);
  assert.ok(got.some((n) => n.to === 'p0' && /forgot/i.test(n.text)));
});

test('digging outside the camp does nothing; other actions in the camp are still refused', () => {
  const w = world();
  const p = w.player('p0')!;
  w.act('p0', { t: 'dig' });
  assert.equal(p.ore, 0);
  w.sendToCamp(p, 'Test.', 'short');
  const cash = p.cash;
  w.act('p0', { t: 'manage', post: 'army', index: 2 });
  assert.equal(p.cash, cash);
});

test('test players dig their way out of the camp', () => {
  let s = 3;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const w = world();
  for (const p of w.players) p.test = true;
  const p = w.player('p0')!;
  w.sendToCamp(p, 'Test.', 'harsh');
  for (let i = 0; i < 48 && p.campWeeks > 0; i++) {
    botsAct(w, rnd);
    w.tick();
  }
  assert.equal(p.campWeeks, 0);
});
