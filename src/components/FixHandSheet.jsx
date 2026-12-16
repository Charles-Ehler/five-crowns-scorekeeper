import { useState } from 'react';
import { useHand } from '../hooks/useHand.js';
import { wildRankWordForRound } from '../lib/fiveCrowns.js';
import { editHand } from '../lib/games.js';
import Avatar from './Avatar.jsx';
import ScorePad from './ScorePad.jsx';
import Sheet from './Sheet.jsx';

// Correct a hand that's already saved. `opened` is remembered from when the
// sheet opened, so a change made elsewhere meanwhile isn't overwritten.
export default function FixHandSheet({ game, round, colors, onClose, onSaved }) {
  const [opened] = useState(() => game.rounds.find((r) => r.roundNumber === round)?.scores ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const hand = useHand({ gameId: game.id, players: game.players, round, saved: opened });

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await editHand(game.id, round, hand.scores(), opened);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Sheet title={`Fix ${wildRankWordForRound(round)}`} onClose={onClose}>
      <ul className="mb-4 grid grid-cols-2 gap-2">
        {game.players.map((p) => {
          const { score, wentOut } = hand.entryOf(p.id);
          const on = hand.step === p.id;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur();
                  hand.go(p.id);
                }}
                aria-pressed={on}
                className={`press flex min-h-12 w-full items-center gap-2 rounded-xl px-2 text-left ring-2 ${on ? 'bg-sunk ring-fg' : 'ring-line'}`}
              >
                <Avatar name={p.name} color={colors[p.id]} className="h-8 w-8 text-sm" />
                <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                <span className="pr-1 text-lg font-extrabold tabular-nums">{wentOut ? 'Out' : score || '–'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <ScorePad hand={hand} players={game.players} colors={colors} round={round} saving={saving} error={error} onSave={save} inSheet />
    </Sheet>
  );
}
