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
import { useStage } from '../hooks/useStage.js';
import { wildRankWordForRound } from '../lib/fiveCrowns.js';
import { formatDate, listNames, summarizeGame, timestampMs } from '../lib/gameSummary.js';
import { formatRelativeDate } from '../lib/relativeDate.js';
import { computeStats, playerKey } from '../lib/stats.js';
import { colorForName } from '../lib/suits.js';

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
    records.push({ label: 'Best game', value: stats.bestGame.total, unit: 'points', who: stats.bestGame.playerName, gameId: stats.bestGame.gameId, createdAt: stats.bestGame.createdAt });
  }
  const blowout = [...summaries].sort((a, b) => b.margin - a.margin)[0];
  if (blowout) {
    records.push({ label: 'Biggest win', value: blowout.margin, unit: 'points ahead', who: listNames(blowout.winners.map((w) => w.player.name)), gameId: blowout.game.id, createdAt: blowout.game.createdAt });
  }
  const closest = [...summaries].sort((a, b) => a.margin - b.margin)[0];
  if (closest && closest !== blowout) {
    records.push({ label: 'Closest finish', value: closest.margin, unit: closest.margin === 1 ? 'point in it' : 'points in it', who: listNames(closest.winners.map((w) => w.player.name)), gameId: closest.game.id, createdAt: closest.game.createdAt });
  }
  const streaker = [...stats.players].sort((a, b) => b.longestStreak - a.longestStreak)[0];
  if (streaker?.longestStreak >= 2) {
    records.push({ label: 'Longest streak', value: streaker.longestStreak, unit: 'wins in a row', who: streaker.name });
  }
  const closer = [...stats.players].sort((a, b) => b.roundsOut - a.roundsOut)[0];
  if (closer?.roundsOut > 0) {
    records.push({ label: 'Goes out most', value: closer.roundsOut, unit: closer.roundsOut === 1 ? 'hand' : 'hands', who: closer.name, note: `${Math.round(closer.outRate * 100)}% of hands` });
  }
  if (stats.bestComeback) {
    records.push({ label: 'Best comeback', value: stats.bestComeback.comebackSize, unit: 'points made up', who: stats.bestComeback.playerName, note: `From ${wildRankWordForRound(stats.bestComeback.roundNumber)}`, gameId: stats.bestComeback.gameId, createdAt: stats.bestComeback.createdAt });
  }
  if (stats.worstRound) {
    records.push({ label: 'Roughest hand', value: stats.worstRound.score, unit: 'points', who: stats.worstRound.playerName, note: wildRankWordForRound(stats.worstRound.roundNumber), gameId: stats.worstRound.gameId, createdAt: stats.worstRound.createdAt });
  }
  if (stats.worstGame) {
    records.push({ label: 'Roughest game', value: stats.worstGame.total, unit: 'points', who: stats.worstGame.playerName, gameId: stats.worstGame.gameId, createdAt: stats.worstGame.createdAt });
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

  const topWins = data ? Math.max(0, ...data.stats.players.map((p) => p.wins)) : 0;
  const leaders = topWins ? data.stats.players.filter((p) => p.wins === topWins).map((p) => p.name) : [];
  useStage(leaders[0] && colorForName(leaders[0]));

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

  const last = completed.at(-1);
  const { winners, margin } = summarizeGame(last);
  const champs = winners.map((w) => w.player.name);
  const streak = players.find((p) => playerKey(p.name) === playerKey(champs[0])).currentStreak;

  return (
    <div className="flex flex-1 flex-col">
      <header className="wrap flex flex-col gap-6 pb-8 pt-2 sm:flex-row-reverse sm:items-end sm:justify-between">
        <span className="relative mt-12 flex shrink-0 gap-3 self-start sm:self-auto">
          <CrownPip className="crown-drop absolute -top-12 left-1/2 z-10 h-14 w-14 -translate-x-1/2 text-gold [filter:drop-shadow(0_2px_0_var(--color-ink))]" />
          {leaders.slice(0, 3).map((name) => <CourtCard key={name} name={name} className={leaders.length > 1 ? 'text-[11px] md:text-[14px]' : 'text-[15px] md:text-[21px]'} />)}
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-5xl leading-[0.95] md:text-7xl">{leaders.length === 1 ? `${leaders[0]} has the most crowns` : `${listNames(leaders)} share the lead`}</h1>
          <p className="mt-3 text-lg leading-snug">
            {stats.totalGames} {stats.totalGames === 1 ? 'game' : 'games'}{completed[0].createdAt ? ` since ${formatDate(completed[0].createdAt)}` : ''}. The last was {formatRelativeDate(last.createdAt) || 'a while ago'}.
          </p>
          <Link to={`/history/${last.id}`} viewTransition className="inline-flex min-h-11 items-center text-lg font-bold leading-snug underline underline-offset-4">
            {listNames(champs)} {champs.length > 1 ? 'shared it' : 'won it'}{champs.length === 1 && margin !== null && ` by ${margin}`}{champs.length === 1 && streak >= 2 && `, ${streak} in a row now`}
          </Link>
        </div>
      </header>

      <div className="paper">
        <div className="wrap space-y-12 py-8">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-3xl">Crowns won</h2>
            {canFilter && (
              <div className="flex gap-1" role="group" aria-label="Which players to show">
                {[['regulars', 'Regulars'], ['everyone', 'Everyone']].map(([key, label]) => (
                  <button key={key} type="button" onClick={() => changeScope(key)} aria-pressed={scope === key} className={`press min-h-11 px-2 font-bold ${scope === key ? 'underline decoration-[3px] underline-offset-8' : 'text-soft'}`}>{label}</button>
                ))}
              </div>
            )}
          </div>
          <p className="mb-2 text-soft">Tap someone to follow them down the page.</p>
          <CrownTally players={shown} focus={focus} onFocus={setFocus} />
        </section>

      <Section title="Side by side" hint="Tap a heading to sort. The best in each column is gold.">
        <PlayerTable players={shown} focus={focus} />
      </Section>

      <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-10">
        <Section className="min-w-0" title="Head to head" hint="Read across: wins against each person, in games they both played.">
          <HeadToHead key={scope} players={shown} pairs={stats.pairs.filter((p) => p.names.every((n) => shownKeys.has(playerKey(n))))} focus={focus} />
        </Section>
        <Section className="min-w-0" title="Every game" hint="Best scores sit at the top. Ringed dots won. Tap a game to open it.">
          <SeasonTimeline games={completed} focus={focus} />
        </Section>
      </div>

      <Section title="Record book">
        <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
          {records.map((r) => <li key={r.label} className="border-t border-line"><RecordCard {...r} /></li>)}
        </ul>
      </Section>
        </div>
      </div>
    </div>
  );
}
