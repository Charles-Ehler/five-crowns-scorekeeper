// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarizeGame } from './gameSummary.js';
import { formatRelativeDate } from './relativeDate.js';
import { computeStats, playerDocId } from './stats.js';
import { seatColors } from './suits.js';

const ts = (ms) => ({ toMillis: () => ms, toDate: () => new Date(ms) });
// Each row is one hand; the first player in `out` order goes out.
const game = (id, at, names, rows, extra = {}) => {
  const players = names.map((name, i) => ({ id: `${id}-${i}`, name }));
  const rounds = rows.map((row, r) => ({ roundNumber: r + 1, scores: Object.fromEntries(players.map((p, i) => [p.id, { score: row[i], wentOut: i === 0 }])) }));
  return { id, players, rounds, status: 'complete', createdAt: ts(at), ...extra };
};
const rows = (...row) => Array.from({ length: 11 }, () => row);
const find = (stats, name) => stats.players.find((p) => p.name === name);

test('wins, averages, streaks and places', () => {
  const s = computeStats([
    game('c', 3, ['Ann', 'Ben', 'Cal'], rows(1, 2, 3)),
    game('b', 2, ['Ann', 'Ben', 'Cal'], rows(4, 2, 4)),
    game('a', 1, ['Ann', 'Ben', 'Cal'], rows(0, 2, 3)),
    game('x', 4, ['Ann', 'Ben', 'Cal'], rows(9, 0, 3), { status: 'in_progress' }),
  ]);
  const ann = find(s, 'Ann');
  assert.equal(s.totalGames, 3, 'unfinished games do not count');
  assert.deepEqual([ann.wins, ann.gamesPlayed, ann.longestStreak, ann.currentStreak], [2, 3, 1, 1]);
  assert.equal(ann.average, 55 / 3);
  assert.deepEqual(ann.history.map((h) => [h.gameId, h.placement]), [['c', 1], ['b', 2], ['a', 1]]);
  assert.equal(ann.outRate, 1);
  assert.equal(s.bestGame.total, 0);
});

test('head to head counts the same person however their name was typed', () => {
  const s = computeStats([game('a', 1, ['Bob', 'Ann'], rows(0, 5)), game('b', 2, ['bob ', 'Ann'], rows(0, 5))]);
  assert.deepEqual(s.pairs.map((p) => [p.games, p.wins.map((w) => w.wins)]), [[2, [2, 0]]]);
});

test('a shared crown is a win for each and nobody beats the other', () => {
  const s = computeStats([game('a', 1, ['Ann', 'Ben', 'Cal'], rows(5, 5, 6))]);
  assert.deepEqual(['Ann', 'Ben', 'Cal'].map((n) => find(s, n).wins), [1, 1, 0]);
  const annBen = s.pairs.find((p) => p.names.includes('Ann') && p.names.includes('Ben'));
  assert.deepEqual(annBen.wins.map((w) => w.wins), [0, 0]);
  assert.equal(annBen.matches[0].winnerName, null);
});

test('filled-in hands count in the total but not in round records', () => {
  const g = game('a', 1, ['Ann', 'Ben', 'Cal'], rows(0, 10, 5));
  g.rounds[0].scores['a-2'] = { score: 90, wentOut: false, filled: true };
  const s = computeStats([g]);
  const cal = find(s, 'Cal');
  assert.equal(cal.average, 90 + 5 * 10);
  assert.equal(s.worstRound.score, 10);
  assert.equal(cal.worstRound.score, 5);
  assert.deepEqual([cal.roundsOut, cal.roundsPlayed], [0, 10]);
});

test('old games with gaps still count', () => {
  const g = game('a', 1, ['Ann', 'Ben'], rows(3, 5));
  delete g.createdAt;
  delete g.rounds[2].scores['a-1'];
  const s = computeStats([g]);
  assert.equal(find(s, 'Ben').average, 50);
  assert.equal(find(s, 'Ann').wins, 1);
});

test('finishing order and margins', () => {
  const s = summarizeGame(game('a', 1, ['Ann', 'Ben', 'Cal'], [[5, 5, 20]]));
  assert.deepEqual(s.ranked.map((r) => r.place), [1, 1, 3]);
  assert.equal(s.margin, 15);
  assert.equal(summarizeGame(game('a', 1, ['Ann', 'Ben'], [[5, 5]])).margin, null);
});

test("last night's game was yesterday, not today", () => {
  const at = (...d) => ts(new Date(...d).getTime());
  const morning = new Date(2026, 11, 16, 9);
  assert.equal(formatRelativeDate(at(2026, 11, 15, 22), morning), 'yesterday');
  assert.equal(formatRelativeDate(at(2026, 11, 16, 1), morning), 'today');
  assert.equal(formatRelativeDate(at(2026, 11, 2, 12), morning), '2 weeks ago');
});

test('a full table is seven different colors, whatever the seat order', () => {
  const players = ['Charles', 'Cory', 'Jordan', 'Jeff', 'Bob', 'Donna', 'Phil'].map((name, i) => ({ id: String(i), name }));
  const colors = seatColors(players);
  assert.equal(new Set(Object.values(colors)).size, 7);
  assert.deepEqual(seatColors([...players].reverse()), colors);
});

test('record ids only change for names with a slash', () => {
  assert.equal(playerDocId(' 50% Bob '), '50% bob');
  assert.equal(playerDocId('A/B'), 'a%2Fb');
});

test('one person typed twice in an old game is not their own rival', () => {
  assert.deepEqual(computeStats([game('a', 1, ['Bob', 'bob', 'Ann'], rows(1, 2, 3))]).pairs.filter((p) => !p.names.includes('Ann')), []);
});
