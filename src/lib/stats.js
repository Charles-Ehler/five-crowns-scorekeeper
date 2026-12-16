import { computeTotals, computeWinnerIds } from './fiveCrowns.js';

const IMPROVED_MIN_GAMES = 4; // need real history before "last 3 vs overall" means anything

export function playerKey(name) {
  return name.trim().toLowerCase();
}

// Where this player's record and photo are filed. A slash would split the
// path; every other name keeps the id it has always had.
export function playerDocId(name) {
  return playerKey(name).replaceAll('/', '%2F');
}

function emptyPlayerStat(name) {
  return {
    name,
    gamesPlayed: 0,
    wins: 0,
    gameTotals: [],
    timeline: [], // { createdAtMs, won, total }, chronological, for streaks + most-improved
    roundsOut: 0,
    roundsPlayed: 0,
    worstRound: null,
    bestGame: null,
    worstGame: null,
    history: [], // { gameId, createdAt, total, placement, won, opponentNames }, for the player detail page
  };
}

function pairKeyFor(nameA, nameB) {
  return [playerKey(nameA), playerKey(nameB)].sort().join('|');
}

function timestampMs(ts) {
  return ts?.toMillis ? ts.toMillis() : 0;
}

function computeStreaks(timeline) {
  const sorted = [...timeline].sort((a, b) => a.createdAtMs - b.createdAtMs);
  let longest = 0;
  let running = 0;
  for (const entry of sorted) {
    running = entry.won ? running + 1 : 0;
    if (running > longest) longest = running;
  }
  let current = 0;
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    if (!sorted[i].won) break;
    current += 1;
  }
  return { longest, current };
}

// Positive = recent games are scoring lower (better) than this player's
// overall average; null if there isn't enough history to mean anything.
function computeImprovement(timeline) {
  if (timeline.length < IMPROVED_MIN_GAMES) return null;
  const sorted = [...timeline].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const overallAvg = sorted.reduce((sum, t) => sum + t.total, 0) / sorted.length;
  const recent = sorted.slice(-3);
  const recentAvg = recent.reduce((sum, t) => sum + t.total, 0) / recent.length;
  return overallAvg - recentAvg;
}

// Only completed games count toward records; players are matched across
// games by (trimmed, lowercased) name since player ids are per-game UUIDs.
// Each "record" (bestGame, worstRound, etc.) is a single global stat with the
// player/game/date attached, for the Stats page's leaderboard-style cards.
export function computeStats(games) {
  const completed = games.filter((g) => g.status === 'complete');
  const perPlayer = new Map();
  const pairStats = new Map(); // pairKey -> { names: [a,b], games, wins: {playerKey: n}, matches: [] }
  let bestGame = null;
  let worstGame = null;
  let worstRound = null;
  // Biggest gap closed between a player's worst round (relative to the rest
  // of the table that round) and their final placement (relative to the
  // winner), a rough but self-contained "comeback" measure.
  let bestComeback = null;

  for (const game of completed) {
    const totals = computeTotals(game.players, game.rounds);
    const totalValues = Object.values(totals);
    const lowestTotal = Math.min(...totalValues);
    const winnerIds = computeWinnerIds(game.players, game.rounds);
    const createdAtMs = timestampMs(game.createdAt);

    const roundMinByNumber = new Map();
    for (const round of game.rounds) {
      const scoresThisRound = game.players
        .filter((p) => !round.scores?.[p.id]?.filled)
        .map((p) => round.scores?.[p.id]?.score)
        .filter((s) => s !== undefined);
      if (scoresThisRound.length) roundMinByNumber.set(round.roundNumber, Math.min(...scoresThisRound));
    }

    for (const p of game.players) {
      const key = playerKey(p.name);
      if (!perPlayer.has(key)) perPlayer.set(key, emptyPlayerStat(p.name));
      const stat = perPlayer.get(key);

      const won = winnerIds.includes(p.id);
      stat.gamesPlayed += 1;
      stat.gameTotals.push(totals[p.id]);
      stat.timeline.push({ createdAtMs, won, total: totals[p.id] });
      if (won) stat.wins += 1;

      let worstRoundGap = null;
      for (const round of game.rounds) {
        const entry = round.scores?.[p.id];
        // Filled-in rounds (joined late) count toward the total via
        // computeTotals, but weren't played, so they stay out of round stats.
        if (!entry || entry.filled) continue;
        stat.roundsPlayed += 1;
        if (entry.wentOut) stat.roundsOut += 1;

        const roundRecord = {
          playerName: p.name,
          gameId: game.id,
          createdAt: game.createdAt,
          roundNumber: round.roundNumber,
          score: entry.score,
        };
        if (!worstRound || roundRecord.score > worstRound.score) worstRound = roundRecord;
        if (!stat.worstRound || roundRecord.score > stat.worstRound.score) stat.worstRound = roundRecord;

        const roundMin = roundMinByNumber.get(round.roundNumber) ?? entry.score;
        const gap = entry.score - roundMin;
        if (worstRoundGap === null || gap > worstRoundGap.gap) {
          worstRoundGap = { gap, roundNumber: round.roundNumber };
        }
      }

      if (worstRoundGap && worstRoundGap.gap > 0) {
        const finalGap = totals[p.id] - lowestTotal;
        const comebackSize = worstRoundGap.gap - finalGap;
        if (comebackSize > 0 && (!bestComeback || comebackSize > bestComeback.comebackSize)) {
          bestComeback = {
            playerName: p.name,
            gameId: game.id,
            createdAt: game.createdAt,
            roundNumber: worstRoundGap.roundNumber,
            comebackSize,
          };
        }
      }

      const gameRecord = { playerName: p.name, gameId: game.id, createdAt: game.createdAt, total: totals[p.id] };
      if (!bestGame || gameRecord.total < bestGame.total) bestGame = gameRecord;
      if (!worstGame || gameRecord.total > worstGame.total) worstGame = gameRecord;
      if (!stat.bestGame || gameRecord.total < stat.bestGame.total) stat.bestGame = gameRecord;
      if (!stat.worstGame || gameRecord.total > stat.worstGame.total) stat.worstGame = gameRecord;

      const placement = 1 + game.players.filter((other) => totals[other.id] < totals[p.id]).length;
      stat.history.push({
        gameId: game.id,
        createdAt: game.createdAt,
        total: totals[p.id],
        placement,
        won,
        opponentNames: game.players.filter((other) => other.id !== p.id).map((other) => other.name),
      });
    }

    // Pairwise record for every two players who shared this game, not just
    // strict 2-player games, so head-to-head works in group games too.
    for (let i = 0; i < game.players.length; i += 1) {
      for (let j = i + 1; j < game.players.length; j += 1) {
        const a = game.players[i];
        const b = game.players[j];
        if (playerKey(a.name) === playerKey(b.name)) continue; // one person typed twice
        const key = pairKeyFor(a.name, b.name);
        if (!pairStats.has(key)) {
          pairStats.set(key, { names: [a.name, b.name], games: 0, wins: {}, matches: [] });
        }
        const pair = pairStats.get(key);
        pair.games += 1;
        const aWon = winnerIds.includes(a.id);
        const bWon = winnerIds.includes(b.id);
        let winnerName = null;
        if (aWon && !bWon) {
          pair.wins[playerKey(a.name)] = (pair.wins[playerKey(a.name)] ?? 0) + 1;
          winnerName = a.name;
        } else if (bWon && !aWon) {
          pair.wins[playerKey(b.name)] = (pair.wins[playerKey(b.name)] ?? 0) + 1;
          winnerName = b.name;
        }
        pair.matches.push({ gameId: game.id, createdAt: game.createdAt, winnerName });
      }
    }
  }

  const players = [...perPlayer.values()].map((stat) => {
    const { longest, current } = computeStreaks(stat.timeline);

    return {
      name: stat.name,
      gamesPlayed: stat.gamesPlayed,
      wins: stat.wins,
      average: stat.gameTotals.length ? stat.gameTotals.reduce((sum, t) => sum + t, 0) / stat.gameTotals.length : 0,
      longestStreak: longest,
      currentStreak: current,
      improvement: computeImprovement(stat.timeline),
      roundsOut: stat.roundsOut,
      roundsPlayed: stat.roundsPlayed,
      outRate: stat.roundsPlayed ? stat.roundsOut / stat.roundsPlayed : 0,
      worstRound: stat.worstRound,
      bestGame: stat.bestGame,
      worstGame: stat.worstGame,
      history: [...stat.history].sort((a, b) => timestampMs(b.createdAt) - timestampMs(a.createdAt)),
    };
  });

  const pairs = [...pairStats.values()]
    .map((pair) => ({
      names: pair.names,
      games: pair.games,
      wins: pair.names.map((name) => ({ name, wins: pair.wins[playerKey(name)] ?? 0 })),
      matches: [...pair.matches].sort((a, b) => timestampMs(b.createdAt) - timestampMs(a.createdAt)),
    }))
    .sort((a, b) => b.games - a.games);

  return {
    players: players.sort((a, b) => b.gamesPlayed - a.gamesPlayed),
    pairs,
    bestGame,
    worstGame,
    worstRound,
    bestComeback,
    totalGames: completed.length,
  };
}
