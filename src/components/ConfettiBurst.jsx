import { colorVar, SUITS } from '../lib/suits.js';
import Pip from './Pip.jsx';

// Deterministic spread, so it looks the same every render.
const PIECES = Array.from({ length: 40 }, (_, i) => ({
  left: (i * 37) % 100,
  drift: ((i * 53) % 160) - 80,
  spin: ((i * 71) % 540) - 270,
  delay: (i % 10) * 70,
  duration: 1800 + (i % 6) * 260,
  size: 14 + (i % 4) * 6,
  suit: SUITS[i % SUITS.length],
}));

// The deck's five suits rain down when a game ends, each on a scrap of card
// so it shows on a room of any color.
export default function ConfettiBurst() {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="confetti absolute top-0 rounded-[3px] bg-stock p-[3px]"
          style={{ left: `${p.left}%`, color: colorVar(p.suit), fontSize: p.size, animationDelay: `${p.delay}ms`, animationDuration: `${p.duration}ms`, '--drift': `${p.drift}px`, '--spin': `${p.spin}deg` }}
        >
          <Pip suit={p.suit} />
        </span>
      ))}
    </div>
  );
}
