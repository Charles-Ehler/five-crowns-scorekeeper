import { RANK_INDEX, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { flagOf } from '../lib/story.js';
import { colorVar, onColorVar } from '../lib/suits.js';

// The whole game as eleven stripes, 3 to King: the game's flag, filling in as
// it's played. Tap a played one to fix it.
export default function RoundRail({ game, onSelect }) {
  const { rounds, currentRound } = game;
  const played = new Set(rounds.map((r) => r.roundNumber));
  const flag = flagOf(game);
  const cell = 'flex h-11 w-full items-center justify-center text-base font-extrabold md:h-14 md:text-xl';
  return (
    <ol className="rail" aria-label="Hands">
      {RANK_INDEX.map((rank, i) => {
        const round = i + 1;
        const now = round === currentRound;
        const out = flag[i];
        return (
          <li key={rank} aria-current={now ? 'step' : undefined} className={now ? 'now' : undefined}>
            {played.has(round) ? (
              <button type="button" onClick={() => onSelect(round)} aria-label={`${rank}, fix ${wildRankWordForRound(round)}`} title={out ? `${out.name} went out` : undefined} className={`${cell} -outline-offset-4`} style={out ? { background: colorVar(out.color), color: onColorVar(out.color) } : undefined}>{rank}</button>
            ) : (
              <span className={cell}>{rank}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
