// Made-up players and games for the demo. Seeded random, so every fresh demo
// starts from the same history.
const DAY = 86400000;
const NAMES = ['Maya', 'Theo', 'Rosa', 'Gus', 'Priya', 'Wes', 'Grandma June'];
// Who sat down for each finished game, oldest first (indexes into NAMES).
const TABLES = [[0, 1, 2, 3], [0, 1, 4], [1, 2, 3, 0, 4], [0, 1, 2], [6, 0, 1, 2, 3, 4], [3, 1, 0, 2], [0, 1], [2, 4, 0, 1], [0, 1, 2, 3, 4, 5, 6], [1, 0, 3, 2], [4, 2, 1, 0], [0, 1, 2, 3]];

export function seed() {
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const games = {};
  const now = Date.now();

  const deal = (players, count) =>
    Array.from({ length: count }, (_, i) => {
      const out = Math.floor(rnd() * players.length);
      const scores = {};
      players.forEach((p, j) => {
        const score = j === out || rnd() < 0.12 ? 0 : 3 + Math.floor(rnd() * rnd() * (i + 3) * 9);
        scores[p.id] = { score, wentOut: j === out };
      });
      return { roundNumber: i + 1, scores };
    });

  TABLES.forEach((table, g) => {
    const at = now - (TABLES.length - g) * 9 * DAY + DAY * 4;
    const players = table.map((n) => ({ id: `g${g}p${n}`, name: NAMES[n] }));
    const rounds = deal(players, 11);
    const total = (p) => rounds.reduce((sum, r) => sum + r.scores[p.id].score, 0);
    const low = Math.min(...players.map(total));
    games[`demo-${g}`] = {
      players, rounds, currentRound: 11, status: 'complete',
      winnerIds: players.filter((p) => total(p) === low).map((p) => p.id),
      createdAt: { ms: at }, updatedAt: { ms: at + 5400000 }, completedAt: { ms: at + 5400000 },
    };
  });

  const players = [1, 0, 2, 3].map((n) => ({ id: `live${n}`, name: NAMES[n] }));
  games['demo-live'] = {
    players, rounds: deal(players, 4), currentRound: 5, status: 'in_progress', winnerIds: [],
    createdAt: { ms: now - 2400000 }, updatedAt: { ms: now - 300000 }, completedAt: null,
  };

  const people = {};
  NAMES.forEach((name, i) => {
    people[name.toLowerCase()] = { name, lastUsedAt: { ms: now - i * 2 * DAY } };
  });
  return { fiveCrowns_games: games, fiveCrowns_players: people };
}
