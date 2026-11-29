import { test } from 'node:test';
import assert from 'node:assert/strict';
import { botsAct } from '../src/rules/bots';
import { DEFAULT_LOOK } from '../src/look';
import { World } from '../src/rules/world';
import type { Role } from '../src/posts';

const TABLES: Role[][] = [
  ['force', 'wealth', 'leader'],
  ['army', 'police', 'wealth', 'leader'],
  ['army', 'police', 'treasury', 'propaganda', 'leader'],
];

for (const roles of TABLES) {
  test(`a 10-year era with ${roles.length} test players: no card more than twice, numbers in range`, () => {
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const w = new World({
      nation: 'Kolmia',
      eraYears: 10,
      players: roles.map((role, i) => ({ id: `p${i}`, name: `P${i}`, role, look: DEFAULT_LOOK, test: true })),
    }, rnd);
    while (!w.over) {
      botsAct(w, rnd);
      w.tick();
    }
    for (const p of w.players) {
      const most = Math.max(...Object.values(p.seen));
      assert.ok(most <= 2, `${p.name} saw a card ${most} times`);
      assert.ok(p.cash + p.swiss < 20000, `${p.name} money ${p.cash + p.swiss}`);
      assert.ok(p.backing >= -2 && p.backing <= 2);
    }
    assert.ok(w.guard >= 0 && w.guard <= 2);
  });
}
