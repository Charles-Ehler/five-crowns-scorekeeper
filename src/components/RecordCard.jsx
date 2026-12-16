import { Link } from 'react-router-dom';
import { formatDate } from '../lib/gameSummary.js';
import { colorVar } from '../lib/suits.js';
import Pip from './Pip.jsx';

// An all-time record printed on a card, the number where the rank goes.
// Opens the game it happened in when there is one.
export default function RecordCard({ label, value, unit, who, note, gameId, createdAt, suit = 'star' }) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2 text-sm font-bold">
        {label}
        <Pip suit={suit} className="h-4 w-4" style={{ color: colorVar(suit) }} />
      </span>
      <span className="mt-3 block text-5xl font-extrabold leading-none tabular-nums">{value}</span>
      <span className="mt-1 block text-sm text-[#625871]">{unit}</span>
      <span className="mt-auto block pt-4 font-bold leading-tight">{who}</span>
      <span className="block text-sm text-[#625871]">{[note, formatDate(createdAt)].filter(Boolean).join(', ')}</span>
    </>
  );
  const className = 'stock flex h-full flex-col rounded-2xl p-4 text-left';
  return gameId ? <Link to={`/history/${gameId}`} viewTransition className={`press ${className}`}>{body}</Link> : <div className={className}>{body}</div>;
}
