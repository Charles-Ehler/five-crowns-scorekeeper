import assert from 'node:assert/strict';
import test from 'node:test';
import { flagOf, tableTalk, timesOut } from './story.js';

const players = [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bo' }, { id: 'c', name: 'Cy' }];
// hand(3, 'b', 5, 0, 9): hand 3, Bo went out.
const hand = (roundNumber, out, ...s) => ({ roundNumber, scores: Object.fromEntries(players.map((p, i) => [p.id, { score: s[i], wentOut: p.id === out }])) });

test('a flag only shows who was recorded as going out', () => {
  const flag = flagOf({ players, rounds: [hand(2, 'b', 5, 0, 9), hand(1, null, 0, 4, 4)] });
  assert.equal(flag.length, 11);
  assert.equal(flag[0], null); // lowest score is not the same as going out
  assert.equal(flag[1].name, 'Bo');
  assert.equal(flag[2], null);
});

test('counts hands gone out, skipping ones nobody was marked for', () => {
  assert.deepEqual(timesOut({ players, rounds: [hand(1, 'b', 5, 0, 9), hand(2, null, 0, 4, 4), hand(3, 'b', 5, 0, 9), hand(4, 'a', 0, 1, 2)] }), { a: 1, b: 2, c: 0 });
});

test('table talk says the one true thing about the last hand', () => {
  assert.equal(tableTalk(players, []), null);
  assert.equal(tableTalk(players, [hand(1, 'a', 0, 4, 9)]), 'Ann leads by 4');
  assert.equal(tableTalk(players, [hand(2, 'b', 20, 0, 9), hand(1, 'a', 0, 4, 9)]), 'Bo takes the lead from Ann');
  assert.equal(tableTalk(players, [hand(1, 'a', 0, 0, 9)]), 'Ann and Bo are tied for the lead');
  assert.equal(tableTalk(players, [hand(1, 'a', 0, 0, 9), hand(2, 'a', 0, 5, 9)]), 'Ann takes the lead');
  assert.equal(tableTalk(players, [hand(1, 'a', 0, 0, 0)]), 'Everyone is tied');
  assert.equal(tableTalk(players, [1, 2, 3].map((n) => hand(n, 'a', 0, 5, 50))), 'Ann has gone out 3 hands in a row');
  assert.equal(tableTalk(players, [hand(1, 'a', 0, 5, 45)]), 'Cy got stuck with 45');
});

test('a filled-in score is never called a rough hand', () => {
  const h = hand(1, 'a', 0, 5, 45);
  h.scores.c.filled = true;
  assert.equal(tableTalk(players, [h]), 'Ann leads by 5');
});
