import { useState } from 'react';
import { LogOut, Share2, Spade, Undo2, UserMinus, UserPlus } from 'lucide-react';
import { MAX_PLAYERS, MIN_PLAYERS, missedRoundScore, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { addPlayerToGame, isPracticeGame, MAX_NAME_LENGTH, removePlayerFromGame, undoLastHand } from '../lib/games.js';
import Avatar from './Avatar.jsx';
import Sheet, { ConfirmSheet } from './Sheet.jsx';

function Row({ icon: Icon, label, hint, ...props }) {
  return (
    <button type="button" className="press flex min-h-14 w-full items-center gap-4 rounded-xl px-2 py-2 text-left leading-snug disabled:opacity-50" {...props}>
      <Icon size={22} className="shrink-0" />
      <span>
        <span className="block font-bold">{label}</span>
        {hint && <span className="block text-sm text-soft">{hint}</span>}
      </span>
    </button>
  );
}

const Problem = ({ text }) => text && <p role="alert" className="mb-3 font-semibold text-[var(--tone-heart)]">{text}.</p>;

// The things you need a few times a night, out of the way of scoring.
export function TableMenu({ game, onPick, onShare, onNewGame, onEndPractice, onClose }) {
  const practice = isPracticeGame(game.id);
  const last = Math.max(0, ...game.rounds.map((r) => r.roundNumber));
  const full = game.players.length >= MAX_PLAYERS;
  const few = game.players.length <= MIN_PLAYERS;
  return (
    <Sheet title="This game" onClose={onClose}>
      <div className="space-y-1">
        <Row icon={UserPlus} label="Add a player" hint={full ? 'The table is full' : null} disabled={full} onClick={() => onPick('add')} />
        <Row icon={UserMinus} label="Someone’s leaving" hint={few ? 'A game needs two players' : null} disabled={few} onClick={() => onPick('remove')} />
        {last > 0 && <Row icon={Undo2} label={`Undo ${wildRankWordForRound(last)}`} hint="To fix one score, tap that hand’s stripe instead" onClick={() => onPick('undo')} />}
        {!practice && <Row icon={Share2} label="Share this game" hint="Anyone with the link can follow along and score" onClick={onShare} />}
        <Row icon={Spade} label="Start another game" hint={practice ? null : 'This one stays in History'} onClick={onNewGame} />
        {practice && <Row icon={LogOut} label="End practice" onClick={onEndPractice} />}
      </div>
    </Sheet>
  );
}

const FILL = [
  ['highest', 'Highest', 'The worst score at the table for each hand they missed. Joining late never helps.'],
  ['average', 'Average', 'The table’s average for each hand they missed.'],
  ['zero', 'Zero', 'Nothing for hands they missed. Low score wins, so this is a head start.'],
];

export function AddPlayerSheet({ game, onClose }) {
  const [name, setName] = useState('');
  const [fill, setFill] = useState('highest');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const startsOn = (mode) => game.rounds.reduce((sum, r) => sum + missedRoundScore(r, game.players, mode), 0);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await addPlayerToGame(game.id, name, fill);
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <Sheet title="Pull up a chair" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="block font-bold" htmlFor="new-player">Name</label>
        <input id="new-player" data-autofocus value={name} maxLength={MAX_NAME_LENGTH} autoComplete="off" autoCapitalize="words" onChange={(e) => setName(e.target.value)} className="mt-1 h-13 w-full rounded-xl bg-sunk px-4 text-lg font-semibold" />
        {game.rounds.length > 0 && (
          <fieldset className="mt-5">
            <legend className="font-bold">They’d start on</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {FILL.map(([key, label]) => (
                <button key={key} type="button" aria-pressed={fill === key} onClick={() => setFill(key)} className={`press rounded-xl py-2 ring-2 ${fill === key ? 'bg-sunk ring-fg' : 'ring-line'}`}>
                  <span className="block text-2xl font-extrabold tabular-nums">{startsOn(key)}</span>
                  <span className="block text-sm font-semibold">{label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-soft">{FILL.find(([key]) => key === fill)[2]}</p>
          </fieldset>
        )}
        <div className="mt-5">
          <Problem text={error} />
          <button type="submit" disabled={busy || !name.trim()} className="btn btn-solid w-full">{busy ? 'Adding…' : 'Add to the game'}</button>
        </div>
      </form>
    </Sheet>
  );
}

export function RemovePlayerSheet({ game, colors, onClose }) {
  const [leaving, setLeaving] = useState(null);
  const [error, setError] = useState(null);
  async function remove() {
    try {
      await removePlayerFromGame(game.id, leaving.id);
      onClose();
    } catch (err) {
      setError(err.message);
      setLeaving(null);
    }
  }
  if (leaving) {
    return (
      <ConfirmSheet
        key="confirm"
        title={`Take ${leaving.name} out?`}
        message="Every score they have in this game goes too, so it won’t count in their stats. This can’t be undone."
        confirmLabel="Take out"
        onConfirm={remove}
        onClose={() => setLeaving(null)}
      />
    );
  }
  return (
    <Sheet key="pick" title="Who’s leaving?" onClose={onClose}>
      <Problem text={error} />
      <ul className="space-y-1">
        {game.players.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setLeaving(p)} className="press flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left font-bold">
              <Avatar name={p.name} color={colors[p.id]} />
              <span className="min-w-0 truncate">{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

export function UndoSheet({ game, onClose }) {
  // The hand they saw when they asked, even if the game moves on meanwhile.
  const [round] = useState(() => Math.max(...game.rounds.map((r) => r.roundNumber)));
  const [error, setError] = useState(null);
  return (
    <ConfirmSheet
      title={`Undo ${wildRankWordForRound(round)}?`}
      message={error ? `${error}.` : 'Everyone’s scores for that hand are erased and you score it again.'}
      confirmLabel="Undo hand"
      onClose={onClose}
      onConfirm={() => undoLastHand(game.id, round).then(onClose, (err) => setError(err.message))}
    />
  );
}
