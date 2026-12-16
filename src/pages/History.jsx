import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import DateCard from '../components/DateCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loading, { Trouble } from '../components/Loading.jsx';
import { CrownPip } from '../components/Pip.jsx';
import { useGames } from '../hooks/useLive.js';
import { TOTAL_ROUNDS, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { formatDate, listNames, summarizeGame } from '../lib/gameSummary.js';
import { playerKey } from '../lib/stats.js';
import { colorVar, onColorVar, seatColors, suitForRound } from '../lib/suits.js';

function Unfinished({ game }) {
  const suit = suitForRound(game.currentRound);
  return (
    <li className="overflow-hidden rounded-2xl" style={{ background: colorVar(suit), color: onColorVar(suit) }}>
      <Link to={`/play/${game.id}`} className="press flex items-center gap-3 p-4 pb-2 -outline-offset-4">
        <span className="min-w-0 flex-1">
          <span className="block font-display text-2xl leading-tight">{wildRankWordForRound(game.currentRound)} are wild</span>
          <span className="block">{game.players.map((p) => p.name).join(', ')}</span>
        </span>
        <span className="flex items-center font-bold">Continue<ChevronRight size={20} /></span>
      </Link>
      <Link to={`/history/${game.id}`} viewTransition className="flex min-h-11 items-center px-4 text-sm font-semibold underline underline-offset-4 -outline-offset-4">
        Hand {game.currentRound} of {TOTAL_ROUNDS}. Details or delete
      </Link>
    </li>
  );
}

function GameRow({ game, highlight }) {
  const { ranked, winners, margin } = summarizeGame(game);
  const colors = seatColors(game.players);
  const names = listNames(winners.map((w) => w.player.name));
  return (
    <li className="border-b border-line last:border-0">
      <Link to={`/history/${game.id}`} viewTransition className="press flex items-center gap-3.5 p-3.5 -outline-offset-4 md:gap-5 md:px-5">
        <DateCard ts={game.createdAt} />
        <span className="relative hidden sm:block">
          <Avatar name={winners[0].player.name} color={colors[winners[0].player.id]} className="h-12 w-12 text-lg" />
          <CrownPip className="absolute -top-3 left-1/2 h-6 w-7 -translate-x-1/2 text-gold [filter:drop-shadow(0_1px_0_var(--color-ink))]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-2xl leading-tight">
            {names} {winners.length > 1 ? 'shared it' : 'won'}{margin !== null && ` by ${margin}`}
          </span>
          <span className="mt-0.5 block text-sm leading-snug text-soft">
            {ranked.map((r, i) => (
              <span key={r.player.id} className={playerKey(r.player.name) === highlight ? 'font-bold text-fg' : ''}>
                {r.player.name}&nbsp;{r.total}{i < ranked.length - 1 ? ', ' : ''}
              </span>
            ))}
          </span>
        </span>
        <ChevronRight size={20} className="shrink-0 text-soft" />
      </Link>
    </li>
  );
}

export default function History() {
  const { data: games, error } = useGames();
  const [player, setPlayer] = useState(null);

  if (!games) return error ? <Trouble title="History won’t load" /> : <Loading label="Finding your games" />;
  if (games.length === 0) {
    return (
      <EmptyState title="No games yet" message="Finish a game and it’s kept here for good.">
        <Link to="/play/new" className="btn btn-solid">Start a game</Link>
      </EmptyState>
    );
  }

  // Whoever plays most comes first.
  const counts = new Map();
  games.forEach((g) =>
    g.players.forEach((p) => {
      const key = playerKey(p.name);
      const was = counts.get(key);
      counts.set(key, { name: was?.name ?? p.name, n: (was?.n ?? 0) + 1 });
    }),
  );
  const people = [...counts.entries()].sort((a, b) => b[1].n - a[1].n);

  const visible = games.filter((g) => !player || g.players.some((p) => playerKey(p.name) === player));
  const unfinished = visible.filter((g) => g.status !== 'complete');
  const finished = visible.filter((g) => g.status === 'complete');
  const months = new Map();
  finished.forEach((g) => {
    const month = formatDate(g.createdAt, { month: 'long', year: 'numeric' }) || 'Undated';
    months.set(month, [...(months.get(month) ?? []), g]);
  });
  const won = finished.filter((g) => summarizeGame(g).winners.some((w) => playerKey(w.player.name) === player)).length;

  return (
    <div className="space-y-8 px-4 pb-10 pt-2 md:px-6">
      <header>
        <h1 className="font-display text-5xl leading-none md:text-7xl">History</h1>
        <p className="mt-2 text-soft" aria-live="polite">
          {player ? `${counts.get(player)?.name ?? ''} won ${won} of ${finished.length}.` : `${finished.length} finished ${finished.length === 1 ? 'game' : 'games'}.`}
        </p>
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Show games with">
          <button type="button" onClick={() => setPlayer(null)} aria-pressed={!player} className={`press min-h-11 shrink-0 rounded-full px-4 font-bold ${player ? 'bg-sunk' : 'bg-fg text-canvas'}`}>Everyone</button>
          {people.map(([key, { name }]) => (
            <button key={key} type="button" onClick={() => setPlayer(player === key ? null : key)} aria-pressed={player === key} className={`press flex min-h-11 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 font-bold ${player === key ? 'bg-fg text-canvas' : 'bg-sunk'}`}>
              <Avatar name={name} className="h-8 w-8 text-sm" />
              {name}
            </button>
          ))}
        </div>
      </header>

      {unfinished.length > 0 && (
        <section>
          <h2 className="mb-2 font-display text-3xl">Still on the table</h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{unfinished.map((g) => <Unfinished key={g.id} game={g} />)}</ul>
        </section>
      )}
      {[...months].map(([label, list]) => (
        <section key={label}>
          <h2 className="mb-2 font-display text-3xl">{label}</h2>
          <ul className="overflow-hidden rounded-3xl bg-surface">{list.map((g) => <GameRow key={g.id} game={g} highlight={player} />)}</ul>
        </section>
      ))}
    </div>
  );
}
