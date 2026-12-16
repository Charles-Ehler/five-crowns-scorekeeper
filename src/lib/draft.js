// The hand being typed right now, kept on this device until it's saved, so a
// refresh, a locked phone, or an app update mid-hand loses nothing. Only one
// hand is ever in progress, so there is one slot.
const KEY = 'fiveCrowns_draft';

export function loadDraft(gameId, round, players) {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY));
    if (draft?.gameId !== gameId || draft.round !== round) return {};
    return Object.fromEntries(
      players
        .map((p) => [p.id, draft.entries?.[p.id]])
        .filter(([, e]) => e && /^\d{0,3}$/.test(e.score))
        .map(([id, e]) => [id, { score: e.score, wentOut: e.wentOut === true }]),
    );
  } catch {
    return {};
  }
}

export function saveDraft(gameId, round, entries) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ gameId, round, entries }));
  } catch {
    // Storage full or blocked: the scores are still on screen.
  }
}

export function clearDraft() {
  localStorage.removeItem(KEY);
}
