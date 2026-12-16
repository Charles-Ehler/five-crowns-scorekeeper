import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CourtCard from '../components/CourtCard.jsx';
import CrownTally from '../components/CrownTally.jsx';
import EmptyState from '../components/EmptyState.jsx';
import HeadToHead from '../components/HeadToHead.jsx';
import Loading, { Trouble } from '../components/Loading.jsx';
import { CrownPip } from '../components/Pip.jsx';
import PlayerTable from '../components/PlayerTable.jsx';
import RecordCard from '../components/RecordCard.jsx';
import SeasonTimeline from '../components/SeasonTimeline.jsx';
import { useGames } from '../hooks/useLive.js';
import { wildRankWordForRound } from '../lib/fiveCrowns.js';
import { formatDate, listNames, summarizeGame, timestampMs } from '../lib/gameSummary.js';
import { formatRelativeDate } from '../lib/relativeDate.js';
import { computeStats, playerKey } from '../lib/stats.js';
import { colorForName, colorVar, onColorVar } from '../lib/suits.js';

const SCOPE_KEY = 'fiveCrowns_statsScope';
const REGULAR_MIN_GAMES = 2;

function readScope() {
  try {
    return localStorage.getItem(SCOPE_KEY) === 'everyone' ? 'everyone' : 'regulars';
  } catch {
    return 'regulars';
  }
}

function Section({ title, hint, children, className = '' }) {
  return (
    <section className={className}>
      <div className="mb-3">
        <h2 className="font-display text-3xl">{title}</h2>
        {hint && <p className="text-soft">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function buildRecords(stats, completed) {
  const records = [];
  const summaries = completed.map((g) => ({ game: g, ...summarizeGame(g) })).filter((s) => s.margin !== null);
  if (stats.bestGame) {
    records.push({ label: 'Best game', value: stats.bestGame.total, unit: 'points', who: stats.bestGame.playerName, gameId: stats.bestGame.gameId, createdAt: stats.bestGame.createdAt, suit: 'club' });
  }
  const blowout = [...summaries].sort((a, b) => b.margin - a.margin)[0];
  if (blowout) {
    records.push({ label: 'Biggest win', value: blowout.margin, unit: 'points ahead', who: listNames(blowout.winners.map((w) => w.player.name)), gameId: blowout.game.id, createdAt: blowout.game.createdAt, suit: 'star' });
  }
  const closest = [...summaries].sort((a, b) => a.margin - b.margin)[0];
  if (closest && closest !== blowout) {
    records.push({ label: 'Closest finish', value: closest.margin, unit: closest.margin === 1 ? 'point in it' : 'points in it', who: listNames(closest.winners.map((w) => w.player.name)), gameId: closest.game.id, createdAt: closest.game.createdAt, suit: 'diamond' });
  }
  const streaker = [...stats.players].sort((a, b) => b.longestStreak - a.longestStreak)[0];
  if (streaker?.longestStreak >= 2) {
    records.push({ label: 'Longest streak', value: streaker.longestStreak, unit: 'wins in a row', who: streaker.name, suit: 'heart' });
  }
  const closer = [...stats.players].sort((a, b) => b.roundsOut - a.roundsOut)[0];
  if (closer?.roundsOut > 0) {
    records.push({ label: 'Goes out most', value: closer.roundsOut, unit: closer.roundsOut === 1 ? 'hand' : 'hands', who: closer.name, note: `${Math.round(closer.outRate * 100)}% of hands`, suit: 'club' });
  }
  if (stats.bestComeback) {
    records.push({ label: 'Best comeback', value: stats.bestComeback.comebackSize, unit: 'points made up', who: stats.bestComeback.playerName, note: `From ${wildRankWordForRound(stats.bestComeback.roundNumber)}`, gameId: stats.bestComeback.gameId, createdAt: stats.bestComeback.createdAt, suit: 'diamond' });
  }
  if (stats.worstRound) {
    records.push({ label: 'Roughest hand', value: stats.worstRound.score, unit: 'points', who: stats.worstRound.playerName, note: wildRankWordForRound(stats.worstRound.roundNumber), gameId: stats.worstRound.gameId, createdAt: stats.worstRound.createdAt, suit: 'spade' });
  }
  if (stats.worstGame) {
    records.push({ label: 'Roughest game', value: stats.worstGame.total, unit: 'points', who: stats.worstGame.playerName, gameId: stats.worstGame.gameId, createdAt: stats.worstGame.createdAt, suit: 'spade' });
  }
  return records;
}

export default function Stats() {
  const { data: games, error } = useGames();
  const [scope, setScope] = useState(readScope);
  const [focus, setFocus] = useState(null);

  const data = useMemo(() => {
    if (!games) return null;
    const completed = games.filter((g) => g.status === 'complete').sort((a, b) => timestampMs(a.createdAt) - timestampMs(b.createdAt));
    const stats = computeStats(games);
    return { completed, stats, records: buildRecords(stats, completed) };
  }, [games]);

  function changeScope(next) {
    setScope(next);
    setFocus(null);
    try {
      localStorage.setItem(SCOPE_KEY, next);
    } catch {
      // Private mode: the choice just isn't remembered.
    }
  }

  if (!data) return error ? <Trouble title="Stats won’t load" /> : <Loading label="Counting crowns" />;
  if (data.completed.length === 0) {
    return (
      <EmptyState title="No crowns yet" message="Finish a game and the counting starts here.">
        <Link to="/play/new" className="btn btn-solid">Start a game</Link>
      </EmptyState>
    );
  }

  const { completed, stats, records } = data;
  const { players } = stats;
  const regulars = players.filter((p) => p.gamesPlayed >= REGULAR_MIN_GAMES);
  const canFilter = regulars.length >= 2 && regulars.length < players.length;
  const shown = canFilter && scope === 'regulars' ? regulars : players;
  const shownKeys = new Set(shown.map((p) => playerKey(p.name)));

  const topWins = Math.max(...players.map((p) => p.wins));
  const leaders = players.filter((p) => p.wins === topWins).map((p) => p.name);
  const last = completed.at(-1);
  const { winners, margin } = summarizeGame(last);
  const champs = winners.map((w) => w.player.name);
  const streak = players.find((p) => playerKey(p.name) === playerKey(champs[0])).currentStreak;
  const room = colorForName(champs[0]);
  let reign = 'Wearing the crown';
  if (champs.length > 1) reign = 'Wearing the crown together';
  else if (streak >= 2) reign = `${streak} wins in a row`;

  return (
    <div className="space-y-10 px-4 pb-10 pt-2 md:px-6">
      <header>
        <h1 className="font-display text-5xl leading-[0.95] md:text-7xl">{leaders.length === 1 ? `${leaders[0]} has the most crowns` : `${listNames(leaders)} share the lead`}</h1>
        <p className="mt-2 text-soft">
          {stats.totalGames} {stats.totalGames === 1 ? 'game' : 'games'}{completed[0].createdAt ? ` since ${formatDate(completed[0].createdAt)}` : ''}. Last one {formatRelativeDate(last.createdAt) || 'a while ago'}.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2">
            <h2 className="font-display text-3xl">Crowns won</h2>
            {canFilter && (
              <div className="flex gap-1" role="group" aria-label="Which players to show">
                {[['regulars', 'Regulars'], ['everyone', 'Everyone']].map(([key, label]) => (
                  <button key={key} type="button" onClick={() => changeScope(key)} aria-pressed={scope === key} className={`press min-h-11 rounded-xl px-3 text-sm font-bold ${scope === key ? 'bg-sunk' : 'text-soft'}`}>{label}</button>
                ))}
              </div>
            )}
          </div>
          <p className="mb-2 px-2 text-sm text-soft">Tap someone to follow them down the page.</p>
          <CrownTally players={shown} focus={focus} onFocus={setFocus} />
        </section>

        <Link to={`/history/${last.id}`} viewTransition className="press flex flex-col items-center justify-center rounded-3xl p-6 text-center" style={{ background: colorVar(room), color: onColorVar(room) }}>
          <span className="relative mt-9 flex gap-3">
            <CrownPip className="crown-drop absolute -top-11 left-1/2 z-10 h-12 w-12 -translate-x-1/2 text-gold [filter:drop-shadow(0_2px_0_var(--color-ink))]" />
            {champs.slice(0, 3).map((name) => <CourtCard key={name} name={name} className={champs.length > 1 ? 'text-[10px]' : 'text-[16px]'} />)}
          </span>
          <span className="mt-5 font-display text-4xl leading-none">{listNames(champs)}</span>
          <span className="mt-2">{reign}.{margin !== null && ` Won the last game by ${margin}.`}</span>
        </Link>
      </div>

      <Section title="Side by side" hint="Tap a heading to sort. The best in each column is gold.">
        <PlayerTable players={shown} focus={focus} />
      </Section>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-6">
        <Section className="min-w-0" title="Head to head" hint="Read across: wins against each person, in games they both played.">
          <HeadToHead key={scope} players={shown} pairs={stats.pairs.filter((p) => p.names.every((n) => shownKeys.has(playerKey(n))))} focus={focus} />
        </Section>
        <Section className="min-w-0" title="Every game" hint="Best scores sit at the top. Ringed dots won. Tap a game to open it.">
          <SeasonTimeline games={completed} focus={focus} />
        </Section>
      </div>

      <Section title="Record book">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {records.map((r) => <li key={r.label}><RecordCard {...r} /></li>)}
        </ul>
      </Section>
    </div>
  );
}
