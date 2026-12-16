import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Flag from '../components/Flag.jsx';
import Loading, { Trouble } from '../components/Loading.jsx';
import Pip from '../components/Pip.jsx';
import { useGames } from '../hooks/useLive.js';
import { useStage } from '../hooks/useStage.js';
import { TOTAL_ROUNDS, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { formatDate, listNames, summarizeGame } from '../lib/gameSummary.js';
import { playerKey } from '../lib/stats.js';
import { colorForName, colorVar, onColorVar, seatColors, suitForRound } from '../lib/suits.js';

function Unfinished({ game }) {
  const suit = suitForRound(game.currentRound);
  return (
    <li className="overflow-hidden rounded-[0.9rem]" style={{ background: colorVar(suit), color: onColorVar(suit) }}>
      <Link to={`/play/${game.id}`} className="press flex items-center gap-3 p-4 pb-2 -outline-offset-4">
        <span className="min-w-0 flex-1">
          <span className="block font-display text-xl leading-tight">{wildRankWordForRound(game.currentRound)} are wild</span>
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
    <li>
      <Link to={`/history/${game.id}`} viewTransition className="press block">
        <Flag game={game} className="h-20 md:h-24" />
        <span className="mt-2 flex items-baseline justify-between gap-3">
          <span className="min-w-0 font-display text-2xl leading-tight">
            {names} {winners.length > 1 ? 'shared it' : `won${margin !== null ? ` by ${margin}` : ''}`}
          </span>
          <span className="shrink-0 font-semibold text-soft">{formatDate(game.createdAt, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
        </span>
        <span className="mt-1 flex flex-wrap gap-x-3.5 gap-y-0.5">
          {ranked.map((r) => (
            <span key={r.player.id} className={`inline-flex items-center gap-1 ${playerKey(r.player.name) === highlight ? 'font-extrabold' : ''}`}>
              <Pip suit={colors[r.player.id]} className="h-3.5 w-3.5" style={{ color: `var(--tone-${colors[r.player.id]})` }} />
              {r.player.name} {r.total}
            </span>
          ))}
        </span>
      </Link>
    </li>
  );
}

export default function History() {
  const { data: games, error } = useGames();
  const [player, setPlayer] = useState(null);
  // The room belongs to whoever you're looking up, or whoever won last.
  const latest = games?.find((g) => g.status === 'complete');
  const host = player ?? (latest && summarizeGame(latest).winners[0].player.name);
  useStage(host ? colorForName(host) : null);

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
    <div className="flex flex-1 flex-col">
      <header className="wrap pb-6 pt-2">
        <h1 className="font-display text-5xl leading-none md:text-7xl">History</h1>
        <p className="mt-2 text-lg leading-snug" aria-live="polite">
          {player ? `${counts.get(player)?.name ?? ''} won ${won} of ${finished.length}.` : `${finished.length} finished ${finished.length === 1 ? 'game' : 'games'}.`} Every stripe is a hand, 3 to King, in the color of whoever went out.
        </p>
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Show games with">
          <button type="button" onClick={() => setPlayer(null)} aria-pressed={!player} className={`press min-h-11 shrink-0 rounded-[0.6rem] px-4 font-bold ${player ? 'btn-ghost' : 'btn-stage'}`}>Everyone</button>
          {people.map(([key, { name }]) => (
            <button key={key} type="button" onClick={() => setPlayer(player === key ? null : key)} aria-pressed={player === key} className={`press flex min-h-11 shrink-0 items-center gap-2 rounded-[0.6rem] pl-2 pr-4 font-bold ${player === key ? 'btn-stage' : 'btn-ghost'}`}>
              <Avatar name={name} className="h-8 text-sm" />
              {name}
            </button>
          ))}
        </div>
      </header>

      <div className="paper">
        <div className="wrap space-y-10 py-8">
      {unfinished.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-3xl">Still on the table</h2>
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">{unfinished.map((g) => <Unfinished key={g.id} game={g} />)}</ul>
        </section>
      )}
      {[...months].map(([label, list]) => (
        <section key={label}>
          <h2 className="mb-3 font-display text-3xl">{label}</h2>
          <ul className="grid grid-cols-1 gap-x-8 gap-y-7 md:grid-cols-2">{list.map((g) => <GameRow key={g.id} game={g} highlight={player} />)}</ul>
        </section>
      ))}
        </div>
      </div>
    </div>
  );
}
