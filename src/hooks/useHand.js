import { useEffect, useState } from 'react';
import { loadDraft, saveDraft } from '../lib/draft.js';
import { isScored, nextToScore } from '../lib/fiveCrowns.js';

const BLANK = { score: '', wentOut: false };

// The hand being typed. `step` is what the pad is asking for: 'out' (who went
// out?), a player id (their score), or null (nothing left to ask).
// Pass `saved` to correct a hand that's already in the game; otherwise it's
// the live hand, kept on this device until it's saved.
export function useHand({ gameId, players, round, saved = null }) {
  const key = `${gameId}:${round}`;
  // Hands from before the player who went out was removed have nobody out.
  // Those can be corrected as they are.
  const needsOut = !saved || Object.values(saved).some((e) => e.wentOut);

  const ask = (entries) => {
    if (needsOut && !players.some((p) => entries[p.id]?.wentOut)) return 'out';
    return nextToScore(players, entries, null)?.id ?? null;
  };
  const begin = () => {
    const entries = saved
      ? Object.fromEntries(players.map((p) => [p.id, { score: String(saved[p.id]?.score ?? ''), wentOut: Boolean(saved[p.id]?.wentOut) }]))
      : loadDraft(gameId, round, players);
    // Correcting starts with nobody picked, so a stray tap changes nothing.
    return { key, entries, step: saved ? null : ask(entries), fresh: true };
  };

  const [state, setState] = useState(begin);
  let current = state;
  if (state.key !== key) {
    current = begin();
    setState(current);
  }
  const { entries } = current;
  // Whoever was being scored may have just left the game.
  // With nobody picked, a live hand asks again, in case someone just sat down.
  const picked = current.step === 'out' || players.some((p) => p.id === current.step);
  const step = picked || (saved && current.step === null) ? current.step : ask(entries);

  useEffect(() => {
    if (!saved && Object.keys(entries).length) saveDraft(gameId, round, entries);
  }, [saved, gameId, round, entries]);

  const entryOf = (id) => entries[id] ?? BLANK;
  const missing = players.filter((p) => !isScored(entryOf(p.id)));
  const ready = missing.length === 0 && (!needsOut || players.some((p) => entryOf(p.id).wentOut));

  // Functional updates, so fast taps never drop a digit.
  const setScore = (id, change) =>
    setState((s) => {
      const before = s.entries[id] ?? BLANK;
      // The first key after landing on a player starts over, like a calculator.
      const score = change(s.fresh || before.wentOut ? '' : before.score);
      return { ...s, fresh: false, entries: { ...s.entries, [id]: { score, wentOut: false } } };
    });

  return {
    step,
    ready,
    entryOf,
    started: players.some((p) => isScored(entryOf(p.id))),
    go: (next) => setState((s) => ({ ...s, step: next, fresh: true })),
    digit: (id, d) => setScore(id, (was) => (was.length >= 3 ? was : (was === '0' ? '' : was) + d)),
    put: (id, score) => setScore(id, () => score),
    backspace: (id) =>
      setState((s) => {
        const before = s.entries[id] ?? BLANK;
        return { ...s, fresh: false, entries: { ...s.entries, [id]: { score: before.wentOut ? '' : before.score.slice(0, -1), wentOut: false } } };
      }),
    // One player goes out per hand, always for 0. Whoever had it before goes
    // back to blank.
    goOut: (id) =>
      setState((s) => {
        const next = { ...s.entries, [id]: { score: '0', wentOut: true } };
        players.forEach((p) => {
          if (p.id !== id && next[p.id]?.wentOut) next[p.id] = BLANK;
        });
        return { ...s, entries: next, step: nextToScore(players, next, id)?.id ?? null, fresh: true };
      }),
    next: () => setState((s) => ({ ...s, step: nextToScore(players, s.entries, s.step)?.id ?? ask(s.entries), fresh: true })),
    // Scores in the shape they're saved in. A late joiner's filled-in score
    // keeps its marker unless it was changed.
    scores: () =>
      Object.fromEntries(
        players.map((p) => {
          const { score, wentOut } = entryOf(p.id);
          const was = saved?.[p.id];
          const keepsMark = was?.filled && was.score === Number(score) && !wentOut;
          return [p.id, { score: Number(score), wentOut, ...(keepsMark && { filled: true }) }];
        }),
      ),
  };
}
