import { computeTotals, RANK_INDEX, TOTAL_ROUNDS, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { colorVar, onColorVar, suitForRound } from '../lib/suits.js';
import Avatar from './Avatar.jsx';
import Pip from './Pip.jsx';

// The paper score sheet: hands down the side, players across. With
// onEditRound, each played hand's name is a button that opens it to fix.
export default function ScorecardGrid({ players, rounds, colors, onEditRound }) {
  const byNumber = new Map(rounds.map((r) => [r.roundNumber, r]));
  const totals = computeTotals(players, rounds);
  const lowest = Math.min(...Object.values(totals));
  const anyFilled = rounds.some((r) => players.some((p) => r.scores?.[p.id]?.filled));
  // No dealer marks: only the seats as they are now are stored, so once anyone
  // has joined or left, who dealt an earlier hand can't be known.

  return (
    <div>
      <div className="relative overflow-x-auto" role="region" aria-label="Score sheet" tabIndex={0}>
        <table className="w-full min-w-max tabular-nums">
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="sticky left-0 z-10 bg-surface px-4 py-3 text-left text-sm font-semibold text-soft">Wild</th>
              {players.map((p) => (
                <th key={p.id} scope="col" className="px-3 py-3 text-center text-sm font-bold">
                  <span className="mx-auto flex max-w-24 flex-col items-center gap-1">
                    <Avatar name={p.name} color={colors[p.id]} className="h-10" />
                    <span className="w-full truncate">{p.name}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: TOTAL_ROUNDS }, (_, i) => i + 1).map((n) => {
              const round = byNumber.get(n);
              const suit = suitForRound(n);
              const name = (
                <>
                  <span className="w-5 text-center text-lg font-extrabold">{RANK_INDEX[n - 1]}</span>
                  <Pip suit={suit} className="h-3.5 w-3.5" style={{ color: `var(--tone-${suit})` }} />
                </>
              );
              return (
                <tr key={n} className="border-b border-line last:border-0">
                  <th scope="row" className={`sticky left-0 z-10 bg-surface p-0 text-left ${round ? '' : 'text-soft'}`}>
                    {round && onEditRound ? (
                      <button type="button" onClick={() => onEditRound(n)} aria-label={`${RANK_INDEX[n - 1]}, fix ${wildRankWordForRound(n)}`} className="press flex min-h-11 w-full items-center gap-1.5 px-3 -outline-offset-4">{name}</button>
                    ) : (
                      <span className="flex min-h-11 items-center gap-1.5 px-3"><span className="sr-only">{wildRankWordForRound(n)}</span>{name}</span>
                    )}
                  </th>
                  {players.map((p) => {
                    const entry = round?.scores?.[p.id];
                    if (!entry) return <td key={p.id} />;
                    return (
                      <td key={p.id} className="px-3 text-center text-lg font-semibold">
                        {entry.wentOut ? (
                          <span className="rounded px-1.5 py-0.5 text-sm font-bold" style={{ background: colorVar(colors[p.id]), color: onColorVar(colors[p.id]) }}>Out</span>
                        ) : (
                          <span className={entry.filled ? 'text-soft' : ''}>{entry.score}{entry.filled && <sup>*</sup>}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          {rounds.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-fg">
                <th scope="row" className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-bold">Total</th>
                {players.map((p) => (
                  <td key={p.id} className={`px-3 text-center text-2xl font-extrabold ${totals[p.id] === lowest ? 'text-gold-text' : ''}`}>{totals[p.id]}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {anyFilled && <p className="mt-2 text-sm">* Joined late, so this score was filled in.</p>}
    </div>
  );
}
