import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pause, Play, Trash2 } from 'lucide-react';
import CourtCard from '../components/CourtCard.jsx';
import Flag from '../components/Flag.jsx';
import FlagKey from '../components/FlagKey.jsx';
import FinalTable from '../components/FinalTable.jsx';
import Loading, { Trouble } from '../components/Loading.jsx';
import RaceChart from '../components/RaceChart.jsx';
import ScorecardGrid from '../components/ScorecardGrid.jsx';
import ShareResultButton from '../components/ShareResultButton.jsx';
import { ConfirmSheet } from '../components/Sheet.jsx';
import { TOTAL_ROUNDS, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { formatDate, listNames, summarizeGame } from '../lib/gameSummary.js';
import { deleteGame, subscribeToGame } from '../lib/games.js';
import { useStage } from '../hooks/useStage.js';
import { seatColors, suitForRound } from '../lib/suits.js';

const REPLAY_STEP_MS = 900;

// Scrub or auto-play the game hand by hand: the race grows and the standings
// follow. Only a view, nothing is written.
function Replay({ game, colors }) {
  const last = Math.max(0, ...game.rounds.map((r) => r.roundNumber));
  const [round, setRound] = useState(last);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return undefined;
    if (round >= last) {
      setPlaying(false);
      return undefined;
    }
    const id = setTimeout(() => setRound(round + 1), REPLAY_STEP_MS);
    return () => clearTimeout(id);
  }, [playing, round, last]);

  const where = round === 0 ? 'Before the first deal' : `After ${wildRankWordForRound(round)}`;
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start md:gap-10">
      <section>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-3xl">Replay</h2>
          <p className="font-bold">{where}</p>
        </div>
        <RaceChart players={game.players} rounds={game.rounds} upToRound={round} />
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!playing && round >= last) setRound(0);
              setPlaying(!playing);
            }}
            aria-label={playing ? 'Pause replay' : 'Play replay'}
            className="press flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-fg text-canvas"
          >
            {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
          </button>
          <input
            type="range"
            min={0}
            max={last}
            value={round}
            onChange={(e) => {
              setPlaying(false);
              setRound(Number(e.target.value));
            }}
            aria-label="Hand"
            aria-valuetext={where}
            className="h-11 min-w-0 flex-1 accent-[var(--fg)]"
          />
        </div>
      </section>
      <FinalTable game={{ ...game, rounds: game.rounds.filter((r) => r.roundNumber <= round) }} colors={colors} />
    </div>
  );
}

export default function GameDetail() {
  const { gameId } = useParams();
  const [game, setGame] = useState(undefined);
  const [failed, setFailed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const navigate = useNavigate();
  const colors = useMemo(() => (game ? seatColors(game.players) : {}), [game]);

  useEffect(() => {
    setGame(undefined);
    return subscribeToGame(gameId, (next) => setGame(next), () => setFailed(true));
  }, [gameId]);

  const done = game?.status === 'complete';
  let room = null;
  if (done) room = colors[summarizeGame(game).winners[0].player.id];
  else if (game) room = suitForRound(game.currentRound);
  useStage(room);

  if (failed) return <Trouble title="This game won’t open" />;
  if (game === undefined) return <Loading label="Finding that game" />;
  if (game === null) {
    return (
      <Trouble title="This game is gone" message="It was deleted before it was finished.">
        <Link to="/history" className="btn btn-solid">Back to History</Link>
      </Trouble>
    );
  }

  const { winners, margin } = summarizeGame(game);
  const names = listNames(winners.map((w) => w.player.name));
  let headline = 'Still on the table';
  if (done) headline = winners.length > 1 ? `${names} shared it` : `${names} won`;

  function remove() {
    deleteGame(game.id).then(
      () => navigate('/history', { replace: true }),
      (err) => {
        setDeleting(false);
        setDeleteError(err.message);
      },
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="wrap space-y-6 pb-8 pt-1">
      <Link to="/history" viewTransition className="inline-flex min-h-11 items-center gap-1.5 font-bold"><ArrowLeft size={18} />History</Link>
      <header className="!mt-2 flex items-center gap-5">
        {done && <CourtCard name={winners[0].player.name} color={colors[winners[0].player.id]} className="text-[11px] md:text-[14px]" />}
        <div className="min-w-0">
          <h1 className="font-display text-5xl leading-[0.95] [overflow-wrap:anywhere] md:text-7xl">{headline}</h1>
          <p className="mt-2 text-lg leading-snug">
            {done
              ? `${margin !== null && winners.length === 1 ? `By ${margin} ${margin === 1 ? 'point' : 'points'}. ` : ''}${formatDate(game.createdAt, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`
              : `Hand ${game.currentRound} of ${TOTAL_ROUNDS}. ${wildRankWordForRound(game.currentRound)} are wild.`}
          </p>
        </div>
      </header>
      {game.rounds.length > 0 && <div className="edge flex rounded-[0.3rem]"><Flag game={game} className="h-20 md:h-28" /></div>}
      {game.rounds.length > 0 && <FlagKey game={game} className="max-w-xl text-lg" />}
      {done ? <ShareResultButton game={game} className="btn btn-stage" /> : <Link to={`/play/${game.id}`} className="btn btn-stage w-full sm:w-auto">Continue this game</Link>}
      </div>
      <div className="paper">
        <div className="wrap space-y-10 py-8">
      {game.rounds.length > 0 && (
        <>
          <Replay game={game} colors={colors} />
          <section>
            <h2 className="mb-2 font-display text-3xl">Score sheet</h2>
            <ScorecardGrid players={game.players} rounds={game.rounds} colors={colors} />
          </section>
        </>
      )}

      {done ? (
        <p className="text-sm text-soft">
          Finished games are kept for good. Score wrong?{' '}
          <Link to={`/play/${game.id}`} className="inline-flex min-h-11 items-center font-bold text-fg underline underline-offset-4">Fix a hand</Link>
        </p>
      ) : (
        <div>
          <button type="button" onClick={() => setDeleting(true)} className="btn btn-quiet"><Trash2 size={18} />Delete this game</button>
          {deleteError && <p role="alert" className="mt-2 font-semibold text-[var(--tone-heart)]">Not deleted: {deleteError}.</p>}
        </div>
      )}
        </div>
      </div>

      {deleting && <ConfirmSheet title="Delete this game?" message="It disappears from every device. This can’t be undone." confirmLabel="Delete" onClose={() => setDeleting(false)} onConfirm={remove} />}
    </div>
  );
}
