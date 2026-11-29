import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEDAL_NAMES, type World } from '../src/rules/world';
import { world } from './world-reports.test';

// p0 army, p1 police, p2 treasury, p3 propaganda, p4 the Leader.
const LEADER = 'p4';
const resolve = (w: World, plotter: string) => (w as unknown as { resolveCoup: (c: unknown) => void }).resolveCoup(w.coupOf(w.player(plotter)!));

function invite(w: World, plotter: string, id: string, answer: 'join' | 'refuse' | 'pretend'): void {
  w.act(plotter, { t: 'invite', target: id });
  w.act(id, { t: 'answer', coupId: w.coupOf(w.player(plotter)!)!.id, answer });
}

test('a medal costs capital by rank and is announced to everyone', () => {
  const w = world();
  w.capital = 10;
  const heard: [string, string][] = [];
  w.onNotice = (to, text) => heard.push([to, text]);
  w.act(LEADER, { t: 'medal', target: 'p1', rank: 1, name: 'order of the steady spoon' });
  assert.equal(w.capital, 6);
  assert.deepEqual(w.player('p1')!.medal, { name: 'ORDER OF THE STEADY SPOON', rank: 1, week: 0 });
  assert.ok(heard.some(([to, t]) => to === 'all' && t.includes('SILVER ORDER OF THE STEADY SPOON')));
  assert.equal(w.viewFor('p0').medals[0].to, 'p1');
});

test('not enough capital, ministers and smaller medals are refused', () => {
  const w = world();
  w.capital = 3;
  w.act(LEADER, { t: 'medal', target: 'p1', rank: 1, name: 'X' });
  assert.equal(w.player('p1')!.medal, null);
  w.act('p0', { t: 'medal', target: 'p1', rank: 0, name: 'X' });
  assert.equal(w.player('p1')!.medal, null);
  w.capital = 20;
  w.act(LEADER, { t: 'medal', target: 'p1', rank: 2, name: 'BIG' });
  w.act(LEADER, { t: 'medal', target: 'p1', rank: 0, name: 'SMALL' });
  assert.equal(w.player('p1')!.medal!.name, 'BIG');
  assert.equal(w.capital, 13);
});

test('an empty name gets a ready-made one', () => {
  const w = world();
  w.capital = 5;
  w.act(LEADER, { t: 'medal', target: 'p2', rank: 0, name: '  ' });
  assert.ok(MEDAL_NAMES.includes(w.player('p2')!.medal!.name));
});

test('a loyal decorated minister adds the rank to the defence', () => {
  const w = world();
  invite(w, 'p0', 'p1', 'refuse');
  const before = w.coupNumbers(w.coupOf(w.player('p0')!)!).defence;
  w.capital = 10;
  w.act(LEADER, { t: 'medal', target: 'p2', rank: 2, name: 'GOLDEN TURNIP' });
  assert.equal(w.coupNumbers(w.coupOf(w.player('p0')!)!).defence, before + 3);
});

test('joining a coup tears the medal off in public; a failed coup still costs it', () => {
  const w = world();
  w.capital = 10;
  w.act(LEADER, { t: 'medal', target: 'p1', rank: 0, name: 'TIN STAR' });
  const heard: [string, string][] = [];
  w.onNotice = (to, text) => heard.push([to, text]);
  invite(w, 'p0', 'p1', 'join');
  // Joining is secret: the medal stays on until the day of the coup.
  assert.ok(w.player('p1')!.medal);
  resolve(w, 'p0');
  assert.equal(w.player('p1')!.medal, null);
  assert.ok(heard.some(([to, t]) => to === 'all' && t.includes('tore off the BRONZE TIN STAR')));
});

test('a new Leader does not honour the old medals, and the camp strips them', () => {
  const w = world();
  w.capital = 10;
  w.act(LEADER, { t: 'medal', target: 'p3', rank: 0, name: 'A' });
  w.sendToCamp(w.player('p3')!, 'Test.', 'short', 4);
  assert.equal(w.player('p3')!.medal, null);

  w.act(LEADER, { t: 'medal', target: 'p2', rank: 0, name: 'B' });
  w.ministries.army.divisions = 3;
  w.ministries.army.loyalty = 90;
  w.ministries.police.realMood = 10;
  w.player('p0')!.backing = 2;
  invite(w, 'p0', 'p1', 'join');
  invite(w, 'p0', 'p3', 'join');
  resolve(w, 'p0');
  assert.equal(w.player('p0')!.role, 'leader');
  assert.equal(w.player('p2')!.medal, null);
});
