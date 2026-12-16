// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cardValue, computePlaces, computeTotals, computeWinnerIds, correctHand, dealerForRound, isPossibleScore,
  MAX_PLAYERS, nextToScore, recordHand, seatPlayer, TOTAL_ROUNDS, undoHand, unseatPlayer,
} from './fiveCrowns.js';
import { seatColors } from './suits.js';

const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i}` }));
const hand = (players, scores, out = 0) => Object.fromEntries(players.map((p, i) => [p.id, { score: scores[i], wentOut: i === out }]));
const newGame = (n = 3) => ({ players: people(n), rounds: [], currentRound: 1, status: 'in_progress', winnerIds: [] });
const play = (game, count, scores = (i) => game.players.map((_, j) => (j === 0 ? 0 : j * 5 + i))) => {
  let g = game;
  for (let i = 0; i < count; i += 1) g = { ...g, ...recordHand(g, g.currentRound, hand(g.players, scores(i))) };
  return g;
};

test('a full game adds up and the lowest total wins', () => {
  const g = play(newGame(3), TOTAL_ROUNDS);
  assert.equal(g.status, 'complete');
  assert.deepEqual(computeTotals(g.players, g.rounds), { p0: 0, p1: 55 + 55, p2: 110 + 55 });
  assert.deepEqual(g.winnerIds, ['p0']);
});

test('ties share the crown and the place', () => {
  const g = play(newGame(3), TOTAL_ROUNDS, () => [0, 0, 8]);
  assert.deepEqual(g.winnerIds, ['p0', 'p1']);
  assert.deepEqual(computePlaces(g.players, g.rounds), { p0: 1, p1: 1, p2: 3 });
});

test('correcting a finished game moves the crown and keeps it finished', () => {
  const g = play(newGame(2), TOTAL_ROUNDS);
  const opened = g.rounds[4].scores;
  const fixed = { ...g, ...correctHand(g, 5, hand(g.players, [300, 0], 1), opened) };
  assert.equal(fixed.status, 'complete');
  assert.equal(fixed.rounds.length, TOTAL_ROUNDS);
  assert.deepEqual(fixed.winnerIds, ['p1']);
});

test('two devices scoring the same hand: a repeat is fine, a conflict is refused', () => {
  const g = play(newGame(2), 1, () => [0, 12]);
  assert.equal(recordHand(g, 1, hand(g.players, [0, 12])), null);
  assert.throws(() => recordHand(g, 1, hand(g.players, [0, 40])), /already saved Threes/);
  assert.throws(() => recordHand(g, 3, hand(g.players, [0, 12])), /moved on/);
});

test('an edit based on an old copy of the hand is refused', () => {
  const g = play(newGame(2), 2);
  const opened = g.rounds[0].scores;
  const changed = { ...g, ...correctHand(g, 1, hand(g.players, [0, 99]), opened) };
  assert.throws(() => correctHand(changed, 1, hand(g.players, [0, 20]), opened), /just changed/);
});

test('a hand never saves with someone missing', () => {
  const g = newGame(3);
  const scores = hand(g.players, [0, 5, 9]);
  delete scores.p2;
  assert.throws(() => recordHand(g, 1, scores), /players changed/);
  assert.throws(() => recordHand(g, 1, { ...scores, p2: { score: NaN, wentOut: false } }), /players changed/);
});

test('undo removes one hand even when tapped twice, and never reopens a finished game', () => {
  const g = play(newGame(2), 3);
  const once = { ...g, ...undoHand(g, 3) };
  assert.equal(once.rounds.length, 2);
  assert.equal(once.currentRound, 3);
  assert.equal(undoHand(once, 3), null);
  assert.throws(() => undoHand(play(newGame(2), 11), 11), /finished/);
});

test('joining or leaving at any point keeps the deal and the circle of seats', () => {
  for (let n = 2; n <= MAX_PLAYERS; n += 1) {
    for (let played = 0; played < TOTAL_ROUNDS; played += 1) {
      const g = play(newGame(n), played);
      const dealer = dealerForRound(g.currentRound, g.players).id;
      const colors = seatColors(g.players);
      if (n < MAX_PLAYERS) {
        const j = { ...g, ...seatPlayer(g, 'Late', 'highest') };
        assert.equal(dealerForRound(j.currentRound, j.players).id, dealer, `join n=${n} after ${played}`);
        const now = seatColors(j.players);
        g.players.forEach((p) => assert.equal(now[p.id], colors[p.id], 'nobody changes color'));
        const ids = j.players.map((p) => p.id);
        const from = ids.indexOf('p0');
        assert.deepEqual([...ids.slice(from), ...ids.slice(0, from)].slice(0, n), g.players.map((p) => p.id), 'same neighbors');
      }
      if (n > 2) {
        for (const p of g.players) {
          const l = { ...g, ...unseatPlayer(g, p.id) };
          const expected = p.id === dealer ? g.players[(g.players.findIndex((x) => x.id === p.id) + 1) % n].id : dealer;
          assert.equal(dealerForRound(l.currentRound, l.players).id, expected, `leave n=${n} after ${played}`);
        }
      }
    }
  }
});

test('a late joiner takes the worst, average or zero for hands they missed, marked as filled', () => {
  const g = play(newGame(3), 2, () => [0, 10, 21]);
  for (const [mode, each] of [['highest', 21], ['average', 10], ['zero', 0]]) {
    const { players, rounds } = seatPlayer(g, 'Late', mode);
    const late = players.find((p) => p.name === 'Late');
    assert.equal(computeTotals(players, rounds)[late.id], each * 2);
    assert.ok(rounds.every((r) => r.scores[late.id].filled));
  }
  assert.throws(() => seatPlayer(g, ' player 1 ', 'highest'), /already in this game/);
});

test('the deal goes around the table', () => {
  assert.deepEqual(Array.from({ length: 5 }, (_, i) => dealerForRound(i + 1, people(3)).id), ['p0', 'p1', 'p2', 'p0', 'p1']);
});

test('score entry goes around to whoever is still missing', () => {
  const players = people(3);
  assert.equal(nextToScore(players, { p1: { score: '', wentOut: true } }, 'p0').id, 'p2');
  assert.equal(nextToScore(players, { p1: { wentOut: true }, p2: { score: '4' } }, 'p2').id, 'p0');
  assert.equal(nextToScore(players, { p0: { score: '0' }, p1: { wentOut: true }, p2: { score: '4' } }, 'p2'), null);
});

test('card values and impossible scores', () => {
  assert.equal(cardValue(0, 1), 20, '3s are wild in round 1');
  assert.equal(cardValue(0, 2), 3);
  assert.equal(cardValue(10, 11), 20, 'Kings are wild in round 11');
  assert.equal(cardValue(10, 1), 13);
  assert.deepEqual([0, 4, 20, 50, 150].map((s) => isPossibleScore(s, 1)), [true, true, true, true, true]);
  assert.deepEqual([1, 2, 3, 151].map((s) => isPossibleScore(s, 1)), [false, false, false, false]);
});

test('winners come from scores', () => {
  assert.deepEqual(computeWinnerIds(people(2), [{ roundNumber: 1, scores: hand(people(2), [9, 4]) }]), ['p1']);
});
