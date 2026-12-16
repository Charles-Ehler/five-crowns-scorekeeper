import { colorVar } from '../lib/suits.js';
import { flagOf } from '../lib/story.js';

// The last hand is in: the game's own flag sweeps up the screen, stripe by
// stripe, then lifts off the winner. Under a second, and only once.
export default function Curtain({ game }) {
  return (
    <div className="curtain pointer-events-none fixed inset-0 z-50 grid grid-cols-11" aria-hidden="true">
      {flagOf(game).map((s, i) => <span key={i} style={{ '--i': i, background: s ? colorVar(s.color) : 'var(--color-stock)' }} />)}
    </div>
  );
}
