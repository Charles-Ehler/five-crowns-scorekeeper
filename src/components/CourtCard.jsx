import { usePlayerPhoto } from '../hooks/useLive.js';
import { colorForName, colorVar, onColorVar } from '../lib/suits.js';
import Photo from './Photo.jsx';
import Pip, { CrownPip } from './Pip.jsx';

// Each half is everything above a line slanting across the card; the second
// is the same half turned upside down, the way Jacks, Queens and Kings are drawn.
const HALF = { clipPath: 'polygon(0 0, 100% 0, 100% 43.5%, 0 55.5%)' };

// A player as a court card: their photo (or initial) doubled head to foot.
// Sizes everything from the font size, so `className` sets the scale with a
// text size, e.g. text-[10px] (a thumbnail) to text-[24px] (the winner).
export default function CourtCard({ name, color = colorForName(name), className = 'text-[10px]' }) {
  const photo = usePlayerPhoto(name);
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  const half = (
    <span className="absolute inset-0" style={HALF}>
      <Photo src={photo} className="absolute inset-x-0 top-0 h-[56%] w-full object-cover">
        <span className="absolute inset-0" style={{ background: colorVar(color), color: onColorVar(color) }}>
          <CrownPip className="absolute left-1/2 top-[8%] h-[1.15em] w-[1.5em] -translate-x-1/2 opacity-90" />
          <span className="absolute inset-x-0 top-[17%] text-center font-display text-[3.4em] leading-none">{initial}</span>
        </span>
      </Photo>
    </span>
  );
  const index = (
    <span className="absolute left-[0.4em] top-[0.4em] flex w-[1.1em] flex-col items-center gap-[0.15em] leading-none" style={{ color: `var(--color-${color === 'star' ? 'ink' : color})` }}>
      <span className="text-[1.35em] font-extrabold">{initial}</span>
      <Pip suit={color} style={{ color: colorVar(color) }} />
    </span>
  );
  return (
    <span className={`stock relative block h-[11.2em] w-[8em] shrink-0 select-none rounded-[0.65em] ${className}`} aria-hidden="true">
      {index}
      <span className="absolute inset-0 rotate-180">{index}</span>
      <span className="absolute inset-x-[1.75em] inset-y-[0.75em] overflow-hidden rounded-[0.2em]">
        {half}
        <span className="absolute inset-0 rotate-180">{half}</span>
      </span>
    </span>
  );
}
