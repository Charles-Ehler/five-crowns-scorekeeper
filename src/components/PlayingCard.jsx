import { RANK_INDEX } from '../lib/fiveCrowns.js';
import { colorVar, suitForRound } from '../lib/suits.js';
import Pip from './Pip.jsx';

// This hand's wild card. Scales from its font size, like CourtCard.
export default function PlayingCard({ round, className = 'text-[12px]' }) {
  const suit = suitForRound(round);
  const index = (
    <span className="absolute left-[0.5em] top-[0.5em] flex w-[1.8em] flex-col items-center gap-[0.2em] leading-none">
      <span className="text-[1.9em] font-extrabold tracking-tight" style={{ color: suit === 'star' ? 'var(--color-ink)' : undefined }}>{RANK_INDEX[round - 1]}</span>
      <Pip suit={suit} className="h-[1.2em] w-[1.2em]" />
    </span>
  );
  return (
    <span aria-hidden="true" className={`stock relative flex h-[11.2em] w-[8em] shrink-0 items-center justify-center rounded-[0.7em] ${className}`} style={{ color: colorVar(suit) }}>
      {index}
      <Pip suit={suit} className="h-[4.2em] w-[4.2em]" />
      <span className="absolute inset-0 rotate-180">{index}</span>
    </span>
  );
}
