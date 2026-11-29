import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTHING_TO_ADD, type World } from '../src/rules/world';
import { world } from './world-reports.test';

const LEADER = 'p4';
const ticks = (w: World, n: number) => { for (let i = 0; i < n; i++) w.tick(); };
const decree = (w: World, title: string, id = LEADER) => w.act(id, { t: 'decree', title });
const lastPaper = (w: World) => w.viewFor('p0').papers.at(-1);

test("the Leader's decree goes into the draft", () => {
  const w = world();
  decree(w, '  ALL MOUSTACHES ARE NOW MANDATORY ');
  assert.deepEqual(w.viewFor(LEADER).draftDecrees, ['ALL MOUSTACHES ARE NOW MANDATORY']);
  assert.equal(w.viewFor('p0').draftDecrees, undefined);
});

test('decrees are printed in capitals', () => {
  const w = world();
  decree(w, 'Tuesday is cancelled');
  assert.deepEqual(w.draftDecrees, ['TUESDAY IS CANCELLED']);
});

test('a minister cannot decree', () => {
  const w = world();
  decree(w, 'FREE CAKE', 'p0');
  assert.equal(w.draftDecrees.length, 0);
});

test('blank titles are refused, long ones cut to 40', () => {
  const w = world();
  decree(w, '   ');
  assert.equal(w.draftDecrees.length, 0);
  const long = 'X'.repeat(60);
  decree(w, long);
  assert.deepEqual(w.draftDecrees, [long.slice(0, 40)]);
});

test('a fourth decree pushes the oldest off', () => {
  const w = world();
  for (const t of ['A', 'B', 'C', 'D']) decree(w, t);
  assert.deepEqual(w.draftDecrees, ['B', 'C', 'D']);
});

test('undecree crosses one out', () => {
  const w = world();
  decree(w, 'A');
  decree(w, 'B');
  w.act(LEADER, { t: 'undecree', index: 0 });
  assert.deepEqual(w.draftDecrees, ['B']);
});

test('every 26 weeks (half a year) the paper prints the draft', () => {
  const w = world();
  decree(w, 'A');
  decree(w, 'B');
  ticks(w, 25);
  assert.ok(!w.papers.some((p) => p.kind === 'decrees'));
  w.tick();
  const p = lastPaper(w)!;
  assert.equal(p.kind, 'decrees');
  assert.equal(p.headline, 'NEW DECREES');
  assert.deepEqual(p.decrees, ['A', 'B']);
  assert.equal(p.about, LEADER);
  assert.equal(w.draftDecrees.length, 0);
});

test('an empty half year still prints', () => {
  const w = world();
  ticks(w, 26);
  const p = lastPaper(w)!;
  assert.equal(p.headline, NOTHING_TO_ADD);
  assert.deepEqual(p.decrees, []);
});

test('papers keep the last three', () => {
  const w = world();
  ticks(w, 104);
  const papers = w.viewFor('p0').papers;
  assert.equal(papers.length, 3);
  for (let i = 1; i < papers.length; i++) assert.ok(papers[i].id > papers[i - 1].id);
});

test('a coup throws away unprinted decrees and both papers reach everyone', () => {
  const w = world();
  decree(w, 'A');
  for (const t of ['p1', 'p2', 'p3']) w.act('p0', { t: 'invite', target: t });
  const coup = w.coupOf(w.player('p0')!)!;
  for (const t of ['p1', 'p2', 'p3']) w.act(t, { t: 'answer', coupId: coup.id, answer: 'join' });
  ticks(w, 20);
  w.act('p0', { t: 'countdown' }); // 6 weeks: resolves in the tick that makes week 26
  ticks(w, 6);
  assert.equal(w.week, 26);
  assert.equal(w.leader?.id, 'p0');
  const [coupPaper, half] = w.viewFor('p1').papers.slice(-2);
  assert.equal(coupPaper.kind, 'coup');
  assert.equal(half.kind, 'decrees');
  assert.equal(half.about, 'p0');
  assert.equal(half.headline, NOTHING_TO_ADD);
});

test('a paused world takes no decrees', () => {
  const w = world();
  w.paused = true;
  decree(w, 'A');
  assert.equal(w.draftDecrees.length, 0);
});

test('the end of the era lists printed decrees', () => {
  const w = world();
  decree(w, 'A');
  ticks(w, w.totalWeeks);
  assert.deepEqual(w.viewFor('p0').decreeLog?.find((d) => d.title === 'A'), { leader: LEADER, title: 'A', week: 26 });
});

// ---------------------------------------------------------------- reactions

/** A world whose first decrees paper (week 26) printed 'A'. */
function printed(): World {
  const w = world();
  decree(w, 'A');
  ticks(w, 26);
  return w;
}

test('ministers may applaud or grumble once at the latest decrees', () => {
  const w = printed();
  assert.equal(w.viewFor('p0').canReact, true);
  assert.equal(w.viewFor(LEADER).canReact, undefined);
  w.act('p0', { t: 'react', applaud: true });
  assert.equal(w.viewFor('p0').canReact, false);
  w.act('p0', { t: 'react', applaud: false }); // a second vote is ignored
  w.act('p1', { t: 'react', applaud: false });
  w.act(LEADER, { t: 'react', applaud: true }); // the Leader cannot vote
  w.draftDecrees = ['B'];
  ticks(w, 26);
  assert.deepEqual(lastPaper(w)!.applause, { applaud: 1, grumble: 1 });
});

test('nobody can react to a paper with nothing to add', () => {
  const w = world();
  ticks(w, 26);
  assert.equal(w.viewFor('p0').canReact, false);
});

test('the Leader hears who grumbled', () => {
  const w = printed();
  const heard: string[] = [];
  w.onNotice = (to, text) => { if (to === LEADER) heard.push(text); };
  w.act('p1', { t: 'react', applaud: false });
  assert.ok(heard.some((t) => t.includes('P1') && t.toLowerCase().includes('grumble')));
});

// ---------------------------------------------------------------- decree reports

test('a printed decree sends some ministers a report about it', () => {
  let got = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const w = world(undefined, seed);
    decree(w, 'ALL MOUSTACHES ARE NOW MANDATORY');
    ticks(w, 26);
    for (const p of w.ministers()) {
      const r = w.viewFor(p.id).reports.find((x) => x.body.includes('ALL MOUSTACHES ARE NOW MANDATORY'));
      if (r) got++;
    }
  }
  assert.ok(got > 10 && got < 70, `decree reports in 20 worlds: ${got}`);
});

test('decree reports only come with real decrees and never to the Leader', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const w = world(undefined, seed);
    decree(w, 'FREE CAKE');
    ticks(w, 26);
    assert.ok(!w.viewFor(LEADER).reports.some((r) => r.body.includes('FREE CAKE')));
    const empty = world(undefined, seed);
    ticks(empty, 26);
    for (const p of empty.players) assert.ok(!empty.viewFor(p.id).reports.some((r) => r.body.includes('{decree}')));
  }
});
