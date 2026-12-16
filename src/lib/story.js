import { computeTotals, TOTAL_ROUNDS } from './fiveCrowns.js';
import { listNames } from './gameSummary.js';
import { seatColors } from './suits.js';

// Who went out in one hand. Only ever what was recorded: if that player has
// since left the game nobody is marked, and the answer is "nobody", not a guess.
export const wentOutIn = (round, players) => players.find((p) => round?.scores?.[p.id]?.wentOut) ?? null;

// A game's flag: eleven stripes, 3 to King, each in the color of whoever went
// out. null is a hand not played yet, or one with nobody marked.
export function flagOf({ players, rounds }) {
  const colors = seatColors(players);
  return Array.from({ length: TOTAL_ROUNDS }, (_, i) => {
    const player = wentOutIn(rounds.find((r) => r.roundNumber === i + 1), players);
    return player && { name: player.name, color: colors[player.id] };
  });
}

// How many hands each player went out, by player id.
export function timesOut({ players, rounds }) {
  const outs = rounds.map((r) => wentOutIn(r, players)?.id);
  return Object.fromEntries(players.map((p) => [p.id, outs.filter((id) => id === p.id).length]));
}

function leaders(players, rounds) {
  const totals = computeTotals(players, rounds);
  const low = Math.min(...Object.values(totals));
  return players.filter((p) => totals[p.id] === low);
}

const ROUGH = 40;

// The one thing worth saying about the hand just scored.
export function tableTalk(players, rounds) {
  if (!rounds.length) return null;
  const sorted = [...rounds].sort((a, b) => a.roundNumber - b.roundNumber);
  const last = sorted.at(-1);
  const now = leaders(players, sorted);
  const before = sorted.length > 1 ? leaders(players, sorted.slice(0, -1)) : [];

  if (now.length === players.length) return 'Everyone is tied';
  if (now.length > 1) return `${listNames(now.map((p) => p.name))} are tied for the lead`;
  if (before.length === 1 && before[0].id !== now[0].id) return `${now[0].name} takes the lead from ${before[0].name}`;
  if (before.length > 1) return `${now[0].name} takes the lead`;

  const out = wentOutIn(last, players);
  let run = 0;
  while (out && wentOutIn(sorted.at(-1 - run), players)?.id === out.id) run += 1;
  if (run >= 3) return `${out.name} has gone out ${run} hands in a row`;

  const played = players.map((p) => ({ p, e: last.scores?.[p.id] })).filter(({ e }) => e && !e.filled).sort((a, b) => b.e.score - a.e.score);
  if (played[0]?.e.score >= ROUGH && played[0].e.score !== played[1]?.e.score) return `${played[0].p.name} got stuck with ${played[0].e.score}`;

  const totals = Object.values(computeTotals(players, sorted)).sort((a, b) => a - b);
  return `${now[0].name} leads by ${totals[1] - totals[0]}`;
}
