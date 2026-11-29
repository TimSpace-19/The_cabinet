import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effectLine, fillText, type TextContext } from '../src/rules/reports/text';
import type { StampChoice } from '../src/rules/reports';

const ctx = (over: Partial<TextContext> = {}): TextContext => ({
  nation: 'Kolmia',
  reader: 'p1',
  leader: { id: 'p9', name: 'Ivo' },
  holders: { treasury: { id: 'p2', name: 'Anna' } },
  sees: ['army', 'police', 'treasury', 'propaganda'],
  sendable: () => true,
  ...over,
});
const choice = (effects: StampChoice['effects'], flavour?: string): StampChoice => ({ label: 'X', flavour, effects });

test('a post placeholder becomes its holder', () => assert.equal(fillText('Ask {treasury}.', ctx()), 'Ask Anna.'));

test('an empty post becomes its title', () =>
  assert.equal(fillText('Ask {police}.', ctx()), 'Ask the Minister of Secret Police.'));

test('{leader} is the Leader by name', () => assert.equal(fillText('{leader} wants cake.', ctx()), 'Ivo wants cake.'));

test('{leader} is "you" when the Leader reads it', () =>
  assert.equal(fillText('Orders from {leader}.', ctx({ reader: 'p9' })), 'Orders from you.'));

test('a post is "you" when its holder reads it', () =>
  assert.equal(fillText('Ask {treasury}.', ctx({ reader: 'p2' })), 'Ask you.'));

test('{nation} and {sender}', () =>
  assert.equal(fillText('{nation}: {sender} asks.', ctx({ sender: 'Max' })), 'Kolmia: Max asks.'));

test('flavour, suspicion and a follow-up', () =>
  assert.equal(
    effectLine(choice({ suspicion: -3, followup: { card: 'a', weeks: 4 } }, 'The Leader is pleased'), ctx()),
    'The Leader is pleased · suspicion -3 · it comes back',
  ));

test('money in leaves a trace', () => assert.ok(effectLine(choice({ money: 90 }), ctx()).includes('+90 to your ledger · a trace')));

test('money out costs', () => assert.ok(effectLine(choice({ money: -60 }), ctx()).includes('-60 from your ledger')));

test('a send names the desk', () =>
  assert.ok(effectLine(choice({ send: { to: 'treasury', card: 'c' } }), ctx()).includes('goes to the Treasury')));

test('a send nobody can take says so', () =>
  assert.ok(effectLine(choice({ send: { to: 'treasury', card: 'c' } }), ctx({ sendable: () => false })).includes('Nobody at the Treasury answers')));

test('a nation number shows when you see that post', () =>
  assert.ok(effectLine(choice({ nation: { loyalty: 4 } }), ctx({ sees: ['army'] })).includes('army loyalty +4')));

test('a nation number is hidden when you do not see that post', () => {
  const line = effectLine(choice({ nation: { loyalty: 4 } }), ctx({ sees: [] }));
  assert.ok(line.includes('army loyalty changes'), line);
  assert.ok(!/\d/.test(line), line);
});

test('backing and guard', () => {
  assert.ok(effectLine(choice({ backing: 1 }), ctx()).includes('support for your coup +1'));
  assert.ok(effectLine(choice({ guard: 1 }), ctx()).includes('your defence +1'));
});

test('a share names the sender', () =>
  assert.ok(effectLine(choice({ money: 80, share: 80 }), ctx({ sender: 'Max' })).includes('+80 for Max')));

test('nothing at all', () => assert.equal(effectLine(choice({}), ctx()), 'Nothing happens'));

import { stampLines } from '../src/rules/reports/text';

test('stamp labels split into the two most even lines', () => {
  assert.deepEqual(stampLines('APPROVED'), ['APPROVED']);
  assert.deepEqual(stampLines('SEND TANKS'), ['SEND', 'TANKS']);
  assert.deepEqual(stampLines('FORWARD TO POLICE'), ['FORWARD', 'TO POLICE']);
  assert.deepEqual(stampLines('PAY EVERYONE TWICE'), ['PAY EVERYONE', 'TWICE']);
});

import { lineWidth } from '../src/rules/reports/text';

test('narrow characters count half on a stamp tag', () => {
  assert.equal(lineWidth('PROPAGANDA'), 10);
  assert.equal(lineWidth('THE LEADER'), 9.5);
  assert.equal(lineWidth('"NOBODY.'), 7);
});
