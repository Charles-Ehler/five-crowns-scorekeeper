import { Link } from 'react-router-dom';
import { formatDate } from '../lib/gameSummary.js';

// One line of the record book: the number, what it is, who did it and when.
// Opens the game it happened in when there is one.
export default function RecordCard({ label, value, unit, who, note, gameId, createdAt }) {
  const body = (
    <>
      <span className="w-[5.5rem] shrink-0 text-right text-[2.6rem] font-extrabold leading-none tabular-nums">{value}</span>
      <span className="min-w-0">
        <span className="block text-lg font-extrabold leading-tight">{label}{who && `, ${who}`}</span>
        <span className="block text-soft">{[unit, note, formatDate(createdAt)].filter(Boolean).join(', ')}</span>
      </span>
    </>
  );
  const className = 'flex min-h-20 items-center gap-4 py-2';
  return gameId ? <Link to={`/history/${gameId}`} viewTransition className={`press ${className}`}>{body}</Link> : <div className={className}>{body}</div>;
}
