import { usePlayerPhoto } from '../hooks/useLive.js';
import { colorVar, onColorVar } from '../lib/suits.js';
import Photo from './Photo.jsx';
import Pip from './Pip.jsx';

// Players as a column of overlapping cards, like solitaire: each one solid in
// its player's color with the name and number big enough to read across a
// table. `on` turns a card white, which is whose turn it is to be scored.
export function Cascade({ label, children }) {
  return <ol className="cascade" aria-label={label}>{children}</ol>;
}

export function CascadeCard({ name, color, on, tight, dense, compact, place, note, children, onClick, cardRef }) {
  const photo = usePlayerPhoto(name);
  const Tag = onClick ? 'button' : 'div';
  return (
    <li ref={cardRef} className="scroll-mt-4" style={on ? { background: 'var(--color-stock)', color: 'var(--color-ink)' } : { background: colorVar(color), color: onColorVar(color) }}>
      <Tag {...(onClick && { type: 'button', onClick, 'aria-current': on || undefined })} className={`flex w-full items-center gap-3 px-3.5 text-left -outline-offset-8 ${tight ? 'min-h-12' : dense ? 'min-h-[3.4rem]' : 'min-h-[4.5rem] py-1.5 md:min-h-[5.5rem] md:px-5'}`}>
        {place && <span className="w-5 shrink-0 text-2xl font-extrabold tabular-nums">{place}</span>}
        <Photo src={photo} className={`aspect-[5/7] shrink-0 rounded-md object-cover ${tight || dense ? 'h-9' : 'h-13'}`}>
          <span style={on ? { color: colorVar(color) } : undefined}><Pip suit={color} className={tight || dense ? 'h-5 w-5' : 'h-7 w-7'} /></span>
        </Photo>
        <span className="min-w-0 flex-1">
          <span className={`font-extrabold ${tight || dense ? 'block truncate' : 'line-clamp-2 break-words'} leading-tight ${tight || dense ? 'text-xl' : compact ? 'text-xl md:text-2xl' : 'text-2xl md:text-3xl'}`}>{name}</span>
          {!tight && note && <span className={`block truncate font-semibold ${dense ? 'text-sm leading-tight' : 'leading-snug'}`}>{note}</span>}
        </span>
        {children}
      </Tag>
    </li>
  );
}

export function BigNumber({ tight, children }) {
  return <span className={`min-w-[3.2rem] text-right font-extrabold leading-none tabular-nums ${tight ? 'text-3xl' : 'text-[2.6rem] md:text-6xl'}`}>{children}</span>;
}
