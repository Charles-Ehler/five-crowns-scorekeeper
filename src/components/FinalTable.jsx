import { summarizeGame } from '../lib/gameSummary.js';
import Avatar from './Avatar.jsx';

// Everyone best first, with how far back they are.
export default function FinalTable({ game, colors }) {
  const { ranked } = summarizeGame(game);
  return (
    <ol className="overflow-hidden rounded-3xl bg-surface text-fg">
      {ranked.map(({ player, total, place }) => (
        <li key={player.id} className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-2 last:border-0">
          <span className="w-5 shrink-0 text-lg font-extrabold tabular-nums text-soft">{place}</span>
          <Avatar name={player.name} color={colors[player.id]} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg font-bold leading-tight">{player.name}</span>
            {place > 1 && <span className="block text-sm text-soft">{total - ranked[0].total} behind</span>}
          </span>
          <span className="min-w-12 text-right text-[2rem] font-extrabold leading-none tabular-nums">{total}</span>
        </li>
      ))}
    </ol>
  );
}
