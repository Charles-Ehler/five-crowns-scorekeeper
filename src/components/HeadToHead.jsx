import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import { formatDate } from '../lib/gameSummary.js';
import { playerKey } from '../lib/stats.js';

function findPair(pairs, a, b) {
  return pairs.find((p) => {
    const keys = p.names.map(playerKey);
    return keys.includes(playerKey(a)) && keys.includes(playerKey(b));
  });
}

function winsFor(pair, name) {
  return pair?.wins.find((w) => playerKey(w.name) === playerKey(name))?.wins ?? 0;
}

// Everyone against everyone. Each cell is the row player's record against the
// column player in games they both played. Tap a cell for the story of that rivalry.
export default function HeadToHead({ players, pairs, focus }) {
  const busiest = pairs.find((p) => p.names.every((n) => players.some((pl) => playerKey(pl.name) === playerKey(n))));
  const [picked, setPicked] = useState(busiest ? busiest.names : null);
  const pair = picked ? findPair(pairs, picked[0], picked[1]) : null;

  return (
    <div className="space-y-3">
      <div role="region" aria-label="Head to head" tabIndex={0} className="relative overflow-x-auto rounded-3xl bg-surface p-2">
        <table className="mx-auto border-separate border-spacing-1">
          <thead>
            <tr>
              <td />
              {players.map((p) => (
                <th key={p.name} scope="col" className="p-1">
                  <span className="flex justify-center" title={p.name}>
                    <span className="sr-only">{p.name}</span>
                    <Avatar name={p.name} className="h-8 w-8 text-xs" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {players.map((row) => (
              <tr key={row.name} className={focus && focus !== playerKey(row.name) ? 'opacity-40' : ''}>
                <th scope="row" className="pr-2 text-right text-sm font-semibold text-fg">
                  <span className="block max-w-[5.5rem] truncate">{row.name}</span>
                </th>
                {players.map((col) => {
                  if (row.name === col.name) {
                    return <td key={col.name} className="h-11 w-12 rounded-lg bg-sunk" />;
                  }
                  const p = findPair(pairs, row.name, col.name);
                  const mine = winsFor(p, row.name);
                  const theirs = winsFor(p, col.name);
                  const tone = !p ? '' : mine > theirs ? 'bg-sunk text-[var(--tone-club)]' : mine < theirs ? 'bg-sunk text-[var(--tone-heart)]' : 'bg-sunk text-soft';
                  const selected = picked && picked.includes(row.name) && picked.includes(col.name);
                  return (
                    <td key={col.name} className="p-0">
                      <button
                        type="button"
                        disabled={!p}
                        onClick={() => setPicked([row.name, col.name])}
                        aria-label={`${row.name} against ${col.name}: ${mine} to ${theirs}`}
                        aria-pressed={Boolean(selected)}
                        className={`press flex h-11 w-12 items-center justify-center rounded-lg text-sm font-bold tabular-nums disabled:cursor-default ${tone} ${selected ? 'ring-2 ring-fg' : ''}`}
                      >
                        {p ? `${mine}–${theirs}` : ''}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pair && (
        <div key={picked.join('|')} className="page-in rounded-3xl bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Avatar name={picked[0]}  />
              <span className="text-3xl font-extrabold tabular-nums">{winsFor(pair, picked[0])}</span>
            </div>
            <p className="text-center text-sm text-soft">
              {picked[0]} vs {picked[1]}
              <br />
              {pair.games} {pair.games === 1 ? 'game' : 'games'} together
            </p>
            <div className="flex items-center gap-2">
              <span className="text-3xl font-extrabold tabular-nums">{winsFor(pair, picked[1])}</span>
              <Avatar name={picked[1]}  />
            </div>
          </div>
          <ul className="mt-3 divide-y divide-line text-sm">
            {pair.matches.slice(0, 5).map((m) => (
              <li key={m.gameId}>
                <NavLink to={`/history/${m.gameId}`} viewTransition className="flex min-h-11 items-center justify-between">
                  <span className="text-soft">{formatDate(m.createdAt)}</span>
                  <span className="font-semibold text-fg">{m.winnerName ? `${m.winnerName} won` : 'Neither won'}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
