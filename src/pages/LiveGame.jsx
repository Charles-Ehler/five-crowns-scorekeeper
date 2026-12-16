import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Ellipsis, FlaskConical, WifiOff, X } from 'lucide-react';
import ConfettiBurst from '../components/ConfettiBurst.jsx';
import CourtCard from '../components/CourtCard.jsx';
import FinalTable from '../components/FinalTable.jsx';
import FixHandSheet from '../components/FixHandSheet.jsx';
import Loading, { Trouble } from '../components/Loading.jsx';
import { CrownPip } from '../components/Pip.jsx';
import PlayingCard from '../components/PlayingCard.jsx';
import RaceChart from '../components/RaceChart.jsx';
import RoundRail from '../components/RoundRail.jsx';
import ScorecardGrid from '../components/ScorecardGrid.jsx';
import ScorePad from '../components/ScorePad.jsx';
import Seats from '../components/Seats.jsx';
import ShareResultButton from '../components/ShareResultButton.jsx';
import { AddPlayerSheet, RemovePlayerSheet, TableMenu, UndoSheet } from '../components/TableSheets.jsx';
import { useHand } from '../hooks/useHand.js';
import { useMedia } from '../hooks/useMedia.js';
import { useSlow } from '../hooks/useSlow.js';
import { useStage } from '../hooks/useStage.js';
import { useWakeLock } from '../hooks/useWakeLock.js';
import { clearDraft, loadDraft } from '../lib/draft.js';
import { cue } from '../lib/feedback.js';
import { cardsDealtForRound, dealerForRound, TOTAL_ROUNDS, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { listNames, summarizeGame } from '../lib/gameSummary.js';
import { endPracticeGame, isPracticeGame, saveHand, subscribeToGame } from '../lib/games.js';
import { CURRENT_GAME_KEY } from '../lib/storageKeys.js';
import { seatColors, suitForRound } from '../lib/suits.js';

export default function LiveGame() {
  const { gameId } = useParams();
  return <Game key={gameId} gameId={gameId} />;
}

function Game({ gameId }) {
  const [game, setGame] = useState(undefined);
  const [live, setLive] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(
    () =>
      subscribeToGame(
        gameId,
        (next, isLive) => {
          setGame(next);
          setLive(isLive);
        },
        () => setFailed(true),
      ),
    [gameId],
  );

  // Which game the Play tab reopens on this device. Finished and deleted
  // games let go, so next time Play goes to a new table.
  const status = game === null ? 'gone' : game?.status;
  useEffect(() => {
    if (status === 'in_progress') localStorage.setItem(CURRENT_GAME_KEY, gameId);
    else if (status && localStorage.getItem(CURRENT_GAME_KEY) === gameId) localStorage.removeItem(CURRENT_GAME_KEY);
  }, [status, gameId]);

  if (failed) return <Trouble title="This game won’t open" />;
  if (game === undefined) return <Loading label="Finding your seats" />;
  if (game === null) {
    return (
      <Trouble title="This game is gone" message={isPracticeGame(gameId) ? 'Practice games only live on the device that started them.' : 'Someone deleted it before it was finished.'}>
        <Link to="/play/new" className="btn btn-solid">Start a new game</Link>
      </Trouble>
    );
  }
  return game.status === 'complete' ? <Finished game={game} live={live} /> : <Table game={game} live={live} />;
}

function Notes({ practice, live, children }) {
  // Opening a game starts from a local copy for a moment; that's not an outage.
  const offline = useSlow(!live, 1500);
  return (
    <>
      {practice && (
        <div className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <FlaskConical size={17} className="shrink-0" />
          <p className="min-w-0 flex-1">Practice. Nothing is saved.</p>
          {children}
        </div>
      )}
      {offline && (
        <p role="status" className="flex items-center gap-2 text-sm font-semibold">
          <WifiOff size={17} className="shrink-0" />
          No connection. Keep typing scores and save when it’s back.
        </p>
      )}
    </>
  );
}

function Toast({ toast, onFix, onClose }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 !m-0 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-4 md:bottom-6">
      {toast && (
        <div key={toast.text} className="rise pointer-events-auto flex items-center gap-1 rounded-2xl bg-ink py-1 pl-4 pr-1 font-semibold text-white ring-1 ring-white/25">
          {toast.text}
          {toast.round && <button type="button" onClick={onFix} className="press min-h-11 rounded-xl px-3 font-bold text-gold underline underline-offset-4">Fix</button>}
          <button type="button" onClick={onClose} aria-label="Dismiss" className="press flex h-11 w-11 items-center justify-center"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}

// Practice only: a plausible hand, so a demo can race to the finish.
function randomScores(game) {
  const out = Math.floor(Math.random() * game.players.length);
  const most = cardsDealtForRound(game.currentRound) * 5;
  return Object.fromEntries(game.players.map((p, i) => [p.id, { score: i === out || Math.random() < 0.15 ? 0 : 4 + Math.floor(Math.random() * most), wentOut: i === out }]));
}

function Table({ game, live }) {
  const navigate = useNavigate();
  const wide = useMedia('(min-width: 768px)');
  const round = game.currentRound;
  const practice = isPracticeGame(game.id);
  const colors = useMemo(() => seatColors(game.players), [game.players]);
  const hand = useHand({ gameId: game.id, players: game.players, round });
  const [padOpen, setPadOpen] = useState(false); // phones only; wider screens always show the pad
  const [sheet, setSheet] = useState(null); // 'menu' | 'add' | 'remove' | 'undo' | { fix: round }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  useWakeLock();
  useStage(suitForRound(round));

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(id);
  }, [toast]);

  // The hand moved on. If this device didn't do it and had scores half typed,
  // say what happened instead of letting them vanish.
  const seen = useRef(round);
  const mine = useRef(false);
  useEffect(() => {
    const before = seen.current;
    seen.current = round;
    if (round < before) {
      // Undone, here or on another device. Anything half typed was for a hand
      // that no longer exists, so don't let it run on into this one.
      clearDraft();
      setPadOpen(false);
      setToast({ text: `${wildRankWordForRound(round)} was undone. Score it again` });
    }
    if (round <= before) return;
    const typed = Object.keys(loadDraft(game.id, before, game.players)).length > 0;
    if (!mine.current && typed) setToast({ text: `${wildRankWordForRound(before)} was saved on another device`, round: before });
    mine.current = false;
    clearDraft();
    setError(null);
    setPadOpen(false);
  }, [round, game.id, game.players]);

  async function save(scores) {
    setSaving(true);
    setError(null);
    mine.current = true;
    try {
      await saveHand(game.id, round, scores);
      clearDraft();
      cue(round === TOTAL_ROUNDS ? 'finished' : 'saved');
      setPadOpen(false);
      setToast({ text: `${wildRankWordForRound(round)} saved`, round });
    } catch (err) {
      mine.current = false;
      // Two people saved at the same moment and the other one landed first. The
      // table has already moved on, so the pad isn't there to show an error.
      if (seen.current > round) setToast({ text: `${wildRankWordForRound(round)} was saved on another device`, round });
      else setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    setSheet(null);
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title: 'Five Crowns', text: 'Follow our Five Crowns game', url });
      await navigator.clipboard.writeText(url);
      return setToast({ text: 'Link copied' });
    } catch (err) {
      return err?.name === 'AbortError' ? null : setToast({ text: 'Couldn’t share. Copy the address instead' });
    }
  }

  function pick(id) {
    hand.go(id);
    setPadOpen(true);
  }

  const scoring = !wide && padOpen;
  const word = wildRankWordForRound(round);
  // Once everyone's typed in, the race previews where this hand would land.
  const chartRounds = hand.ready ? [...game.rounds, { roundNumber: round, scores: hand.scores() }] : game.rounds;
  const race = !scoring && chartRounds.length > 1 && <Race players={game.players} rounds={chartRounds} />;
  const pad = (
    <ScorePad hand={hand} players={game.players} colors={colors} round={round} saveLabel={round === TOTAL_ROUNDS ? 'Finish' : 'Save'} saving={saving} error={error} onSave={() => save(hand.scores())} keyboard={wide || padOpen} />
  );

  return (
    <div className={`space-y-5 px-4 pt-1 md:space-y-6 short:!space-y-2 md:px-6 md:pb-8 ${scoring ? 'pb-[26rem]' : 'pb-24'}`}>
      {!scoring && (
        <Notes practice={practice} live={live}>
          <button type="button" onClick={() => save(randomScores(game))} disabled={saving} className="press min-h-11 px-2 font-bold underline underline-offset-4">Deal a random hand</button>
        </Notes>
      )}

      {scoring ? (
        <h1 className="font-display text-3xl leading-none">{word} are wild</h1>
      ) : (
        <>
          <section className="flex items-start gap-3">
            <div className="min-w-0 flex-1 short:flex short:items-baseline short:gap-4">
              <p className="font-semibold short:hidden">Hand {round} of {TOTAL_ROUNDS}</p>
              <h1 className="font-display">
                <span className="block text-[4.6rem] leading-[0.8] md:text-[7.5rem] short:inline short:!text-3xl">{word}</span>{' '}
                <span className="block pt-2 text-3xl leading-none md:text-5xl short:inline short:!text-3xl">are wild</span>
              </h1>
              <p className="mt-3 text-lg leading-snug short:mt-0"><b>{dealerForRound(round, game.players).name}</b> deals {cardsDealtForRound(round)} cards</p>
            </div>
            <PlayingCard key={round} round={round} className="dealt mt-3 text-[11px] md:text-[17px] short:hidden" />
            <button type="button" onClick={() => setSheet('menu')} aria-label="Game options" className="press btn-ghost flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
              <Ellipsis size={22} />
            </button>
          </section>
          <div className="short:hidden"><RoundRail rounds={game.rounds} currentRound={round} onSelect={(r) => setSheet({ fix: r })} /></div>
        </>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_21rem] md:items-start lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Seats game={game} hand={hand} colors={colors} activeId={wide || padOpen ? hand.step : null} onPick={pick} tight={wide ? undefined : scoring && game.players.length > 4} />
          {race}
        </div>
        {wide && <aside aria-label="Score pad" className="sticky top-0 rounded-3xl bg-surface p-4 text-fg">{pad}</aside>}
      </div>
      {!scoring && game.rounds.length > 0 && <ScoreSheet game={game} colors={colors} onFix={(r) => setSheet({ fix: r })} />}

      {!wide && !padOpen && (
        <div className="dock">
          <button type="button" onClick={() => setPadOpen(true)} className="btn btn-stage min-h-14 w-full text-lg shadow-lg">
            {hand.ready ? `Check and save ${word}` : hand.started ? `Keep scoring ${word}` : `Score ${word}`}
          </button>
        </div>
      )}
      {scoring && (
        <section aria-label="Score pad" className="rise fixed inset-x-0 bottom-0 z-40 !m-0 rounded-t-3xl bg-surface px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-fg">
          <button type="button" onClick={() => setPadOpen(false)} className="press mx-auto flex h-11 items-center px-6 text-sm font-semibold text-soft">Back to the table</button>
          {pad}
        </section>
      )}

      <Toast toast={scoring ? null : toast} onClose={() => setToast(null)} onFix={() => { setSheet({ fix: toast.round }); setToast(null); }} />

      {sheet === 'menu' && (
        <TableMenu
          game={game}
          onPick={setSheet}
          onShare={share}
          onNewGame={() => navigate('/play/new')}
          onEndPractice={() => {
            endPracticeGame(game.id);
            navigate('/play/new');
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'add' && <AddPlayerSheet game={game} onClose={() => setSheet(null)} />}
      {sheet === 'remove' && <RemovePlayerSheet game={game} colors={colors} onClose={() => setSheet(null)} />}
      {sheet === 'undo' && <UndoSheet game={game} onClose={() => setSheet(null)} />}
      {sheet?.fix && (
        <FixHandSheet
          key={sheet.fix}
          game={game}
          round={sheet.fix}
          colors={colors}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setToast({ text: `${wildRankWordForRound(sheet.fix)} fixed` });
            setSheet(null);
          }}
        />
      )}
    </div>
  );
}

function Race({ players, rounds }) {
  return (
    <section>
      <h2 className="mb-2 font-display text-3xl">The race</h2>
      <div className="rounded-3xl bg-surface p-4 text-fg">
        <RaceChart players={players} rounds={rounds} />
        <p className="mt-1 text-sm text-soft">Lowest line wins.</p>
      </div>
    </section>
  );
}

function ScoreSheet({ game, colors, onFix }) {
  return (
    <section>
      <h2 className="font-display text-3xl">Score sheet</h2>
      <p className="mb-2">Tap a hand to fix it.</p>
      <ScorecardGrid players={game.players} rounds={game.rounds} colors={colors} onEditRound={onFix} />
    </section>
  );
}

function Finished({ game, live }) {
  const colors = useMemo(() => seatColors(game.players), [game.players]);
  const { winners, margin } = summarizeGame(game);
  const [fixing, setFixing] = useState(null);
  const names = winners.map((w) => w.player.name);
  // The room takes the winner's color.
  useStage(colors[winners[0].player.id]);
  // Same seats, and the first deal moves on one.
  const rematch = [...game.players.slice(1), game.players[0]].map((p) => p.name);
  const cardSize = winners.length > 2 ? 'text-[9px]' : winners.length > 1 ? 'text-[15px]' : 'text-[21px] md:text-[25px]';

  return (
    <div className="space-y-8 px-4 pb-8 pt-1 md:px-6">
      <ConfettiBurst />
      <Notes practice={isPracticeGame(game.id)} live={live} />
      <section className="flex flex-col items-center text-center">
        <div className="mt-12 flex flex-wrap justify-center gap-5">
          {winners.map((w) => (
            <span key={w.player.id} className="relative">
              <CrownPip className="crown-drop absolute -top-12 left-1/2 z-10 h-14 w-14 -translate-x-1/2 text-gold [filter:drop-shadow(0_2px_0_var(--color-ink))]" />
              <span className="flip-up block"><CourtCard name={w.player.name} color={colors[w.player.id]} className={cardSize} /></span>
            </span>
          ))}
        </div>
        <h1 className="mt-6 font-display text-5xl leading-none md:text-7xl">
          {names.length > 1 ? `${listNames(names)} share the crown` : `${names[0]} takes the crown`}
        </h1>
        <p className="mt-3 text-lg">
          {winners[0].total} points{margin !== null && `, ${margin} ahead`}
        </p>
        <div className="mt-6 grid w-full max-w-md grid-cols-2 gap-3">
          <Link to="/play/new" state={{ names: rematch }} className="btn btn-stage">Deal again</Link>
          <ShareResultButton game={game} />
        </div>
      </section>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-6">
        <section>
          <h2 className="mb-2 font-display text-3xl">Final table</h2>
          <FinalTable game={game} colors={colors} />
        </section>
        <Race players={game.players} rounds={game.rounds} />
      </div>
      <ScoreSheet game={game} colors={colors} onFix={setFixing} />
      {fixing && <FixHandSheet key={fixing} game={game} round={fixing} colors={colors} onClose={() => setFixing(null)} onSaved={() => setFixing(null)} />}
    </div>
  );
}
