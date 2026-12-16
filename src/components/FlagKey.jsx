import { summarizeGame } from '../lib/gameSummary.js';
import { playerKey } from '../lib/stats.js';
import { timesOut } from '../lib/story.js';
import { colorVar, onColorVar, seatColors } from '../lib/suits.js';
import Pip from './Pip.jsx';

// Says what the stripes of a flag mean: whose color is whose, and how often
// they went out. Only counts hands where somebody was marked.
export default function FlagKey({ game, highlight, className = '' }) {
  const colors = seatColors(game.players);
  const outs = timesOut(game);
  return (
    <span className={`block space-y-2 ${className}`}>
      {summarizeGame(game).ranked.map(({ player, total }) => {
        const n = outs[player.id];
        return (
          <span key={player.id} className={`flex items-center gap-2.5 ${playerKey(player.name) === highlight ? 'font-extrabold' : ''}`}>
            <span className="edge-thin flex h-6 w-6 shrink-0 items-center justify-center rounded-[0.2rem]" style={{ background: colorVar(colors[player.id]), color: onColorVar(colors[player.id]) }}>
              <Pip suit={colors[player.id]} className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1 leading-tight [overflow-wrap:anywhere]"><span className="font-bold">{player.name}</span>{n ? ` went out ${['once', 'twice'][n - 1] ?? `${n} times`}` : ''}</span>
            <span className="text-xl font-extrabold leading-none tabular-nums">{total}</span>
          </span>
        );
      })}
    </span>
  );
}
