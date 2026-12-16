import { useEffect, useRef } from 'react';
import { computePlaces, computeTotals, dealerForRound } from '../lib/fiveCrowns.js';
import AnimatedNumber from './AnimatedNumber.jsx';
import { BigNumber, Cascade, CascadeCard } from './Cascade.jsx';

// Everyone at the table, once: who they are, where they stand, and what they
// scored this hand. Cards stay in seat order and never reshuffle, so people
// find themselves in the same spot all night. Tap a card to score that player.
export default function Seats({ game, hand, colors, activeId, onPick, tight, dense }) {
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
    <Cascade label="Players in seat order">
      {players.map((p) => {
        const entry = hand.entryOf(p.id);
        const leading = rounds.length > 0 && places[p.id] === 1;
        const on = activeId === p.id;
        const standing = rounds.length === 0 ? '' : leading ? 'Leading' : `${totals[p.id] - lead} behind`;
        return (
          <CascadeCard
            key={p.id}
            cardRef={(el) => { rowRefs.current[p.id] = el; }}
            name={p.name}
            color={colors[p.id]}
            on={on}
            tight={tight}
            dense={dense}
            note={[standing, dealer.id === p.id && 'dealing'].filter(Boolean).join(', ') || 'Ready'}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              onPick(p.id);
            }}
          >
            {(entry.wentOut || entry.score !== '') && (
              <span className={`shrink-0 rounded-md px-2 py-0.5 text-lg font-extrabold tabular-nums ${on ? 'bg-ink text-white' : 'bg-stock text-ink'}`}>
                <span className="sr-only">This hand: </span>
                {entry.wentOut ? 'Out' : `+${entry.score}`}
              </span>
            )}
            <BigNumber tight={tight || dense}>
              <span className="sr-only">Total: </span>
              <AnimatedNumber value={totals[p.id]} />
            </BigNumber>
          </CascadeCard>
        );
      })}
    </Cascade>
  );
}
