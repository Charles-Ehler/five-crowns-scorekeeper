export const TOTAL_ROUNDS = 11;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 7;

// Players think in card ranks, not round numbers, this is the primary label
// everywhere a round is shown; the round number itself is secondary/internal.
const RANK_WORDS = ['Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens', 'Jacks', 'Queens', 'Kings'];

export const RANK_INDEX = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

// Round 1 deals 3 cards with 3s wild; round 11 deals 13 cards with Kings wild.
export function cardsDealtForRound(round) {
  return round + 2;
}

export function wildRankWordForRound(round) {
  return RANK_WORDS[round - 1];
}

export function createPlayerId() {
  // Browsers only offer randomUUID on https or localhost; the fallback covers
  // trying the demo from a phone over Wi-Fi, and old iPads.
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function computeTotals(players, rounds) {
  const totals = {};
  players.forEach((p) => {
    totals[p.id] = 0;
  });
  rounds.forEach((round) => {
    players.forEach((p) => {
      totals[p.id] += round.scores?.[p.id]?.score ?? 0;
    });
  });
  return totals;
}

// The active round is always the lowest round number with no recorded score yet,
// so editing an earlier round never has to fight with sequential "next round" advancement.
export function computeCurrentRound(rounds) {
  const present = new Set(rounds.map((r) => r.roundNumber));
  for (let round = 1; round <= TOTAL_ROUNDS; round += 1) {
    if (!present.has(round)) return round;
  }
  return TOTAL_ROUNDS;
}

// Lowest total wins; equal lowest totals share the crown. Always worked out
// from the scores, so a stored winner list can never disagree with them.
export function computeWinnerIds(players, rounds) {
  const totals = computeTotals(players, rounds);
  const lowest = Math.min(...Object.values(totals));
  return players.filter((p) => totals[p.id] === lowest).map((p) => p.id);
}

// 1, 1, 3: people on the same total share a place.
export function computePlaces(players, rounds) {
  const totals = computeTotals(players, rounds);
  return Object.fromEntries(players.map((p) => [p.id, 1 + players.filter((o) => totals[o.id] < totals[p.id]).length]));
}

// Dealer rotates one seat per round, derived from the round number and the
// players array's fixed (locked-at-creation) order, no separate
// "dealer" field stored anywhere.
export function dealerForRound(round, players) {
  if (!players.length) return null;
  return players[(round - 1) % players.length];
}

// Someone joining mid-game needs a score for each round they missed. Lowest
// total wins, so 0 would hand them a head start. 'highest' (the default)
// matches the worst hand at the table that round, 'average' the rounded mean,
// 'zero' is the old no-penalty behavior.
export const JOIN_FILL_MODES = ['highest', 'average', 'zero'];

export function missedRoundScore(round, players, mode = 'highest') {
  if (mode === 'zero') return 0;
  const scores = players.map((p) => round.scores?.[p.id]?.score).filter((s) => typeof s === 'number');
  if (!scores.length) return 0;
  if (mode === 'average') return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  return Math.max(...scores);
}

// --- Changes to a game ------------------------------------------------------
// Each takes the game as it is right now in the database and returns the
// fields to write, or null when there is nothing to do. They throw with a
// plain-English message when the change no longer makes sense, which is how
// two devices scoring the same game are kept from overwriting each other.

function withRounds(players, rounds) {
  const complete = rounds.length === TOTAL_ROUNDS;
  return {
    players,
    rounds,
    currentRound: computeCurrentRound(rounds),
    status: complete ? 'complete' : 'in_progress',
    winnerIds: complete ? computeWinnerIds(players, rounds) : [],
  };
}

function sameScores(a, b, players) {
  return players.every((p) => a?.[p.id]?.score === b?.[p.id]?.score && Boolean(a?.[p.id]?.wentOut) === Boolean(b?.[p.id]?.wentOut));
}

function requireEveryone(game, scores) {
  const ids = Object.keys(scores);
  if (ids.length !== game.players.length || !game.players.every((p) => Number.isInteger(scores[p.id]?.score) && scores[p.id].score >= 0)) {
    throw new Error('The players changed on another device. Check everyone has a score and save again');
  }
}

const replaceRound = (rounds, roundNumber, scores) =>
  [...rounds.filter((r) => r.roundNumber !== roundNumber), { roundNumber, scores }].sort((a, b) => a.roundNumber - b.roundNumber);

// Saving a hand for the first time. Saving the same scores twice is fine (a
// retry after a dropped connection); different scores are refused.
export function recordHand(game, roundNumber, scores) {
  const saved = game.rounds.find((r) => r.roundNumber === roundNumber);
  if (saved && sameScores(saved.scores, scores, game.players)) return null;
  if (saved) throw new Error(`Someone already saved ${wildRankWordForRound(roundNumber)} on another device`);
  if (roundNumber !== computeCurrentRound(game.rounds)) throw new Error('The game moved on another device');
  requireEveryone(game, scores);
  return withRounds(game.players, replaceRound(game.rounds, roundNumber, scores));
}

// Correcting a saved hand. `opened` is the hand as it was when editing began.
export function correctHand(game, roundNumber, scores, opened) {
  const saved = game.rounds.find((r) => r.roundNumber === roundNumber);
  if (!saved) throw new Error('That hand was undone on another device');
  if (sameScores(saved.scores, scores, game.players)) return null;
  if (!sameScores(saved.scores, opened, game.players)) throw new Error('Someone else just changed this hand. Close it and look again');
  requireEveryone(game, scores);
  return withRounds(game.players, replaceRound(game.rounds, roundNumber, scores));
}

// `expected` is the hand the person saw when they tapped Undo, so two people
// tapping it at once remove one hand, not two.
export function undoHand(game, expected) {
  if (game.status === 'complete') throw new Error('This game is finished. Tap a hand in the score sheet to correct it');
  const last = Math.max(0, ...game.rounds.map((r) => r.roundNumber));
  if (last < expected) return null;
  if (last > expected) throw new Error('The game moved on another device');
  return withRounds(game.players, game.rounds.filter((r) => r.roundNumber !== last));
}

// The dealer comes from a player's position in the list, so adding or
// removing a seat would make the deal jump to someone else. Seats are a
// circle: turning the list keeps everyone's neighbors and keeps the deal put.
function keepDealer(players, round, dealerId) {
  const n = players.length;
  const shift = (players.findIndex((p) => p.id === dealerId) - ((round - 1) % n) + n) % n;
  return [...players.slice(shift), ...players.slice(0, shift)];
}

export const cleanName = (name) => name.trim().replace(/\s+/g, ' ');

export function seatPlayer(game, name, fillMode) {
  const trimmed = cleanName(name);
  if (game.status === 'complete') throw new Error('This game is finished');
  if (!trimmed) throw new Error('Type a name');
  if (game.players.length >= MAX_PLAYERS) throw new Error(`Games are capped at ${MAX_PLAYERS} players`);
  // Stats match players across games by name, so two people with the same
  // name in one game would merge into one record.
  if (game.players.some((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase())) throw new Error(`${trimmed} is already in this game`);
  // The z keeps late arrivals last when seat colors are handed out, so nobody
  // already at the table changes color (see seatColors).
  const id = `z${game.players.length}-${createPlayerId()}`;
  const rounds = game.rounds.map((r) => ({
    ...r,
    // filled marks a score the player didn't actually play, so stats can
    // count it in their total but leave it out of round records.
    scores: { ...r.scores, [id]: { score: missedRoundScore(r, game.players, fillMode), wentOut: false, filled: true } },
  }));
  const dealer = dealerForRound(game.currentRound, game.players);
  return withRounds(keepDealer([...game.players, { id, name: trimmed }], game.currentRound, dealer.id), rounds);
}

// Leaving removes the player and every score they had in this game, so a
// half-played game never counts toward their stats. If they were dealing, the
// next seat deals.
export function unseatPlayer(game, playerId) {
  if (game.status === 'complete') throw new Error('This game is finished');
  const at = game.players.findIndex((p) => p.id === playerId);
  if (at === -1) return null;
  if (game.players.length <= MIN_PLAYERS) throw new Error(`Games need at least ${MIN_PLAYERS} players`);
  const dealer = dealerForRound(game.currentRound, game.players);
  const dealerId = dealer.id === playerId ? game.players[(at + 1) % game.players.length].id : dealer.id;
  const players = keepDealer(game.players.filter((p) => p.id !== playerId), game.currentRound, dealerId);
  const rounds = game.rounds.map((r) => {
    const scores = { ...r.scores };
    delete scores[playerId];
    return { ...r, scores };
  });
  return withRounds(players, rounds);
}

// --- Entering a hand ----------------------------------------------------------
// While a hand is being typed, each player has { score: string, wentOut }.

export const isScored = (entry) => Boolean(entry?.wentOut) || (entry?.score ?? '') !== '';

// The next player still missing a score, going around from afterId.
export function nextToScore(players, entries, afterId) {
  const from = players.findIndex((p) => p.id === afterId);
  for (let i = 1; i <= players.length; i += 1) {
    const p = players[(from + i + players.length) % players.length];
    if (p.id !== afterId && !isScored(entries[p.id])) return p;
  }
  return null;
}

// Card values: 3-10 face value, J Q K = 11 12 13, this hand's wild = 20,
// Joker = 50.
export function cardValue(rankIndex, round) {
  return rankIndex === round - 1 ? 20 : rankIndex + 3;
}
export const JOKER_VALUE = 50;

// Every total the cards left in a hand could add up to. Used only to flag a
// likely typo, never to block. ponytail: ignores that the deck has just six
// Jokers, so absurdly high totals in late hands pass.
const possible = new Map();
export function isPossibleScore(score, round) {
  if (!possible.has(round)) {
    const values = [...RANK_INDEX.map((_, i) => cardValue(i, round)), JOKER_VALUE];
    const sums = new Set([0]);
    for (let c = 0; c < cardsDealtForRound(round); c += 1) {
      for (const s of [...sums]) values.forEach((v) => sums.add(s + v));
    }
    possible.set(round, sums);
  }
  return possible.get(round).has(score);
}
