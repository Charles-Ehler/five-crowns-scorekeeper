import { useEffect, useRef } from 'react';
import { computePlaces, computeTotals, dealerForRound } from '../lib/fiveCrowns.js';
import AnimatedNumber from './AnimatedNumber.jsx';
import Avatar from './Avatar.jsx';
import { CrownPip } from './Pip.jsx';

// Everyone at the table, once: who they are, where they stand, and what they
// scored this hand. Rows stay in seat order and never reshuffle, so people
// find themselves in the same spot all night. Tap a row to score that player.
export default function Seats({ game, hand, colors, activeId, onPick, tight }) {
  const { players, rounds, currentRound } = game;
  const totals = computeTotals(players, rounds);
  const places = computePlaces(players, rounds);
  const lead = Math.min(...Object.values(totals));
  const dealer = dealerForRound(currentRound, players);
  const rowRefs = useRef({});

  // Only phones cover the rows with the pad.
  useEffect(() => {
    if (tight === undefined) return;
    rowRefs.current[activeId]?.scrollIntoView({ block: 'center' });
  }, [activeId, tight]);

  return (
    <ol className="overflow-hidden rounded-3xl bg-surface text-fg" aria-label="Players in seat order">
      {players.map((p) => {
        const entry = hand.entryOf(p.id);
        const leading = rounds.length > 0 && places[p.id] === 1;
        const on = activeId === p.id;
        const standing = rounds.length === 0 ? '' : leading ? 'Leading' : `${totals[p.id] - lead} behind`;
        return (
          <li key={p.id} ref={(el) => { rowRefs.current[p.id] = el; }} className="scroll-mt-4 border-b border-line last:border-0">
            <button
              type="button"
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                onPick(p.id);
              }}
              aria-current={on || undefined}
              className={`flex w-full items-center gap-3 px-3.5 text-left -outline-offset-4 transition-colors ${tight ? 'min-h-12 py-1' : 'min-h-[4.25rem] py-2'} ${on ? 'bg-sunk' : ''}`}
            >
              <span className="relative">
                <Avatar name={p.name} color={colors[p.id]} className={tight ? 'h-9 w-9' : 'h-11 w-11 text-lg'} />
                {leading && <CrownPip className="absolute -top-2.5 left-1/2 h-5 w-6 -translate-x-1/2 text-gold [filter:drop-shadow(0_1px_0_var(--color-ink))]" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-bold leading-tight">{p.name}</span>
                {!tight && (
                  <span className="block truncate text-sm text-soft">
                    {[standing, dealer.id === p.id && 'dealing'].filter(Boolean).join(', ') || 'Ready'}
                  </span>
                )}
              </span>
              {(entry.wentOut || entry.score !== '') && (
                <span className={`shrink-0 rounded-lg px-2 py-0.5 font-bold tabular-nums ${entry.wentOut ? 'bg-club text-white' : 'bg-sunk'} ${on && !entry.wentOut ? 'ring-2 ring-fg' : ''}`}>
                  <span className="sr-only">This hand: </span>
                  {entry.wentOut ? 'Out' : `+${entry.score}`}
                </span>
              )}
              <span className={`min-w-[3.2rem] text-right font-extrabold leading-none tabular-nums ${tight ? 'text-2xl' : 'text-[2rem]'}`}>
                <span className="sr-only">Total: </span>
                <AnimatedNumber value={totals[p.id]} />
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
