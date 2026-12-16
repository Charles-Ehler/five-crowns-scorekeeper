import Avatar from './Avatar.jsx';
import { CrownPip } from './Pip.jsx';
import { playerKey } from '../lib/stats.js';

const MAX_DRAWN = 12;

// Wins drawn as crowns, one per game won, so the leader is obvious at a
// glance. Tapping a player highlights them across the whole dashboard.
export default function CrownTally({ players, focus, onFocus }) {
  const sorted = [...players].sort((a, b) => b.wins - a.wins || b.wins / b.gamesPlayed - a.wins / a.gamesPlayed);

  return (
    <ul className="divide-y divide-line">
      {sorted.map((p) => {
        const key = playerKey(p.name);
        const dimmed = focus && focus !== key;
        return (
          <li key={key}>
            <button
              type="button"
              onClick={() => onFocus(focus === key ? null : key)}
              aria-pressed={focus === key}
              className={[
                'press flex w-full items-center gap-3 px-1 py-2 text-left transition-opacity',
                focus === key ? 'bg-sunk' : '',
                dimmed ? 'opacity-50' : '',
              ].join(' ')}
            >
              <Avatar name={p.name} />
              <span className="w-24 shrink-0 md:w-32 truncate text-lg font-bold text-fg">{p.name}</span>
              <span className="flex min-w-0 flex-1 items-center pr-3">
                {p.wins === 0 && <span className="text-sm text-soft">None yet</span>}
                {Array.from({ length: Math.min(p.wins, MAX_DRAWN) }, (_, i) => (
                  // Crowns overlap like a held hand when there isn't room for them all.
                  <span key={i} className="min-w-0 flex-[0_1_2.1rem]"><CrownPip className="h-7 w-7 max-w-none text-gold [filter:drop-shadow(0_1px_0_var(--color-ink))]" /></span>
                ))}
                {p.wins > MAX_DRAWN && <span className="ml-1 text-sm font-bold">+{p.wins - MAX_DRAWN}</span>}
              </span>
              <span className="shrink-0 text-right text-sm text-soft">
                <span className="text-3xl font-extrabold tabular-nums text-fg">{p.wins}</span> of {p.gamesPlayed}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
