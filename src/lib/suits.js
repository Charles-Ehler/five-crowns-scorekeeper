// Player colors. Five Crowns has five suits; a full table is seven people, so
// two more pips join in: the crown (violet) and the bell (tangerine, a real
// suit in German decks). Pips are drawn in components/Pip.jsx, because iPhones
// can turn the text characters into emoji.
export const SUITS = ['spade', 'heart', 'diamond', 'club', 'star'];
export const SEAT_COLORS = ['heart', 'diamond', 'club', 'star', 'spade', 'violet', 'tangerine'];

// The suit a hand is dressed in.
export function suitForRound(round) {
  return SUITS[(round - 1) % SUITS.length];
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

const homeSeat = (name) => hashString(name.trim().toLowerCase()) % SEAT_COLORS.length;

// The same name always gets the same color, in every game and in stats.
export function colorForName(name) {
  return SEAT_COLORS[homeSeat(name)];
}

// Colors for one game: everyone keeps their usual color unless someone at the
// table already has it, then they take the next free one. Goes by player id,
// not seat order, so colors hold still when the seats turn.
export function seatColors(players) {
  const taken = new Set();
  const byId = {};
  for (const p of [...players].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    let i = homeSeat(p.name);
    while (taken.has(SEAT_COLORS[i]) && taken.size < SEAT_COLORS.length) i = (i + 1) % SEAT_COLORS.length;
    taken.add(SEAT_COLORS[i]);
    byId[p.id] = SEAT_COLORS[i];
  }
  return byId;
}

export const colorVar = (key) => `var(--color-${key})`;
// Text that reads on a solid block of this color.
export const onColorVar = (key) => (key === 'star' ? 'var(--color-ink)' : '#fff');
