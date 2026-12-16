import { usePlayerPhoto } from '../hooks/useLive.js';
import { colorForName, colorVar, onColorVar } from '../lib/suits.js';
import Photo from './Photo.jsx';

// The small round version of a player, always next to their written name.
export default function Avatar({ name, color = colorForName(name), className = 'h-10 w-10 text-base' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold dark:ring-1 dark:ring-white/30 ${className}`}
      style={{ background: colorVar(color), color: onColorVar(color) }}
    >
      <Photo src={usePlayerPhoto(name)} className="m-[2px] h-[calc(100%-4px)] w-[calc(100%-4px)] rounded-full object-cover">
        {name.trim().charAt(0).toUpperCase() || '?'}
      </Photo>
    </span>
  );
}
