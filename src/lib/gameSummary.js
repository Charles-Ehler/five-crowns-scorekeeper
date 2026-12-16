import { computeTotals } from './fiveCrowns.js';

// One game reduced to what History and Stats show: finishing order with
// totals (ties share a place), the winners, and how far ahead the winner
// finished. margin is null when nobody is second (co-winners only).
export function summarizeGame(game) {
  const totals = computeTotals(game.players, game.rounds);
  const ranked = [...game.players]
    .sort((a, b) => totals[a.id] - totals[b.id])
    .map((player) => ({
      player,
      total: totals[player.id],
      place: 1 + game.players.filter((o) => totals[o.id] < totals[player.id]).length,
    }));
  const winners = ranked.filter((r) => r.place === 1);
  const runnerUp = ranked.find((r) => r.place > 1);
  return {
    totals,
    ranked,
    winners,
    margin: runnerUp && winners.length ? runnerUp.total - winners[0].total : null,
  };
}

export function timestampMs(ts) {
  return ts?.toMillis ? ts.toMillis() : 0;
}

export function formatDate(ts, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return ts?.toDate ? ts.toDate().toLocaleDateString(undefined, options) : '';
}

export function listNames(names) {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
