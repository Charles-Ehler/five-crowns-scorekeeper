import { RANK_INDEX, wildRankWordForRound } from '../lib/fiveCrowns.js';

// The whole game as eleven little cards, 3 to King. Tap a played one to fix
// it. Takes its color from the room behind it.
export default function RoundRail({ rounds, currentRound, onSelect }) {
  const played = new Set(rounds.map((r) => r.roundNumber));
  const cell = 'flex h-11 w-full items-center justify-center rounded-lg text-sm font-bold md:text-base';
  return (
    <ol className="grid grid-cols-11 gap-1" aria-label="Hands">
      {RANK_INDEX.map((rank, i) => {
        const round = i + 1;
        const now = round === currentRound;
        return (
          <li key={rank} aria-current={now ? 'step' : undefined}>
            {played.has(round) ? (
              <button type="button" onClick={() => onSelect(round)} aria-label={`${rank}, fix ${wildRankWordForRound(round)}`} className={`press btn-ghost ${cell}`}>{rank}</button>
            ) : (
              <span className={`${cell} ${now ? 'stock -translate-y-1' : ''}`}>{rank}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
