import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MANAGEMENT } from '../src/rules/actions';
import type { World } from '../src/rules/world';
import { world } from './world-reports.test';

// p0 army, p1 police, p2 treasury, p3 propaganda, p4 the Leader.
const LEADER = 'p4';
const coupOf = (w: World, id: string) => w.coupOf(w.player(id)!)!;

/** One week without report cards expiring (their effects would nudge the numbers). */
function tick(w: World): void {
  for (const p of w.players) p.reports = [];
  w.tick();
}

function rumours(w: World): string[] {
  const got: string[] = [];
  w.onNotice = (to, text) => to === LEADER && /Rumour/.test(text) && got.push(text);
  return got;
}

test('below 150 tanks the Army brings 1 less to a coup', () => {
  const w = world();
  const army = w.player('p0')!;
  w.ministries.army.loyalty = 60;
  w.ministries.army.tanks = 150;
  assert.equal(w.powerOf(army), 3);
  w.ministries.army.tanks = 149;
  assert.equal(w.powerOf(army), 2);
});

test('selling tanks for scrap takes 10 tanks', () => {
  const w = world();
  const sell = MANAGEMENT.army.actions.findIndex((a) => /scrap/i.test(a.name));
  const tanks = w.ministries.army.tanks;
  w.act('p0', { t: 'manage', post: 'army', index: sell });
  assert.equal(w.ministries.army.tanks, tanks - 10);
});

test('a parade of 80% or more hides the coup rumours; it fades 2% a week', () => {
  const quiet = world();
  quiet.ministries.army.parade = 100;
  const heard = rumours(quiet);
  quiet.act('p0', { t: 'invite', target: 'p1' });
  quiet.act('p1', { t: 'answer', coupId: coupOf(quiet, 'p0').id, answer: 'join' });
  quiet.act('p0', { t: 'countdown' });
  for (let i = 0; i < 4; i++) tick(quiet);
  assert.deepEqual(heard, []);
  assert.equal(quiet.ministries.army.parade, 92);

  const loud = world();
  loud.ministries.army.parade = 40;
  const heard2 = rumours(loud);
  loud.act('p0', { t: 'invite', target: 'p1' });
  loud.act('p1', { t: 'answer', coupId: coupOf(loud, 'p0').id, answer: 'join' });
  loud.act('p0', { t: 'countdown' });
  for (let i = 0; i < 4; i++) tick(loud);
  assert.equal(heard2.length, 2);
});

test('official mood 99%+ gives the Leader 1 extra capital every 8 weeks; it slips 0.1 a week', () => {
  const happy = world();
  const glum = world();
  glum.ministries.propaganda.mood = 50;
  happy.ministries.propaganda.mood = 100;
  const c0 = happy.capital, g0 = glum.capital;
  for (let i = 0; i < 8; i++) {
    tick(happy);
    tick(glum);
  }
  assert.equal(happy.capital - c0, 3);
  assert.equal(glum.capital - g0, 2);
  assert.equal(happy.ministries.propaganda.mood, 99.2);
});

test('"Record harvest!" adds 0.5 to the official mood', () => {
  const w = world();
  w.ministries.propaganda.mood = 98;
  const harvest = MANAGEMENT.propaganda.actions.findIndex((a) => /harvest/i.test(a.name));
  w.act('p3', { t: 'manage', post: 'propaganda', index: harvest });
  assert.equal(w.ministries.propaganda.mood, 98.5);
});

test('every 100% of election result above 100 adds 1 to the defence, at most 2', () => {
  const w = world();
  w.act('p0', { t: 'invite', target: 'p1' });
  const coup = coupOf(w, 'p0');
  const at = (e: number) => {
    w.ministries.propaganda.election = e;
    return w.coupNumbers(coup).defence;
  };
  const base = at(146);
  assert.equal(at(199), base);
  assert.equal(at(200), base + 1);
  assert.equal(at(300), base + 2);
  assert.equal(at(900), base + 2);
  assert.equal(w.legitimacy(), 2);
});

test('a coup resets the election result to 100%', () => {
  const w = world();
  w.ministries.propaganda.election = 400;
  w.ministries.army.divisions = 3;
  w.ministries.army.loyalty = 90;
  w.ministries.police.realMood = 10;
  w.player('p0')!.backing = 2;
  w.act('p0', { t: 'invite', target: 'p1' });
  w.act('p1', { t: 'answer', coupId: coupOf(w, 'p0').id, answer: 'join' });
  w.act('p0', { t: 'invite', target: 'p2' });
  w.act('p2', { t: 'answer', coupId: coupOf(w, 'p0').id, answer: 'join' });
  (w as unknown as { resolveCoup: (c: unknown) => void }).resolveCoup(coupOf(w, 'p0'));
  assert.equal(w.player('p0')!.role, 'leader');
  assert.equal(w.ministries.propaganda.election, 100);
});

test('the dead counters are gone from the view', () => {
  const v = world().viewFor('p1');
  assert.ok(v.ministries.police && !('arrests' in v.ministries.police) && !('tapped' in v.ministries.police));
  const t = world().viewFor('p2');
  assert.ok(t.ministries.treasury && !('printed' in t.ministries.treasury));
});
