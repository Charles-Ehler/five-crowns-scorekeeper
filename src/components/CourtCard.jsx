import { usePlayerPhoto } from '../hooks/useLive.js';
import { colorForName, colorVar, onColorVar } from '../lib/suits.js';
import Photo from './Photo.jsx';
import Pip from './Pip.jsx';

// A player as a card: their photo, or one big initial in their color.
// Sizes everything from the font size, so `className` sets the scale with a
// text size, e.g. text-[10px] (a thumbnail) to text-[24px] (the winner).
export default function CourtCard({ name, color = colorForName(name), className = 'text-[10px]' }) {
  return (
    <span className={`stock relative block h-[11.2em] w-[8em] shrink-0 select-none overflow-hidden rounded-[0.8em] ${className}`} aria-hidden="true">
      <span className="absolute inset-[0.4em] overflow-hidden rounded-[0.5em]">
        <Photo src={usePlayerPhoto(name)} className="h-full w-full object-cover">
          <span className="flex h-full flex-col items-center justify-center gap-[0.9em]" style={{ background: colorVar(color), color: onColorVar(color) }}>
            <span className="text-[5.4em] font-extrabold leading-[0.8]">{name.trim().charAt(0).toUpperCase() || '?'}</span>
            <Pip suit={color} className="h-[1.9em] w-[1.9em]" />
          </span>
        </Photo>
      </span>
    </span>
  );
}
