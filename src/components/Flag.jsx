import { RANK_INDEX } from '../lib/fiveCrowns.js';
import { colorVar, onColorVar } from '../lib/suits.js';
import { flagOf } from '../lib/story.js';

// The mark a game leaves behind: a stripe per hand, 3 to King, in the color
// of whoever went out. No two games fly the same one.
export default function Flag({ game, className = 'h-16' }) {
  const stripes = flagOf(game);
  const wins = new Map();
  stripes.forEach((s) => s && wins.set(s.name, (wins.get(s.name) ?? 0) + 1));
  return (
    <span role="img" aria-label={`Hands gone out: ${[...wins].map(([name, n]) => `${name} ${n}`).join(', ') || 'none marked'}`} className={`flag ${className}`}>
      {stripes.map((s, i) => <span key={i} style={s ? { background: colorVar(s.color), color: onColorVar(s.color) } : undefined}>{RANK_INDEX[i]}</span>)}
    </span>
  );
}
