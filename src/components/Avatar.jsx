import { usePlayerPhoto } from '../hooks/useLive.js';
import { colorForName, colorVar, onColorVar } from '../lib/suits.js';
import Photo from './Photo.jsx';

// A player's card, small, always next to their written name. Set the height;
// the width follows.
export default function Avatar({ name, color = colorForName(name), className = 'h-11 text-lg' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex aspect-[5/7] shrink-0 items-center justify-center overflow-hidden rounded-[0.3rem] font-extrabold ring-1 ring-white/60 ${className}`}
      style={{ background: colorVar(color), color: onColorVar(color) }}
    >
      <Photo src={usePlayerPhoto(name)} className="h-full w-full object-cover">
        {name.trim().charAt(0).toUpperCase() || '?'}
      </Photo>
    </span>
  );
}
