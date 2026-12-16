import { useSyncExternalStore } from 'react';
import { onSnapshot } from 'firebase/firestore';
import { gamesRef, playersRef } from '../lib/games.js';
import { timestampMs } from '../lib/gameSummary.js';
import { playerDocId } from '../lib/stats.js';

// One shared live listener per list for the whole app. It starts with the
// first screen that needs it and stays on, so switching tabs is instant and
// every device sees new games and photos as they happen.
function liveList(makeRef, shape) {
  let state = { data: undefined, error: null };
  let started = false;
  const listeners = new Set();
  const set = (next) => {
    state = next;
    listeners.forEach((fn) => fn());
  };
  function start() {
    started = true;
    onSnapshot(
      makeRef(),
      { includeMetadataChanges: true },
      (snap) => {
        // Before the server has answered once, the local copy may be empty or
        // hold a single game. Showing that would look like lost history.
        if (snap.metadata.fromCache && state.data === undefined) return;
        set({ data: shape(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), error: null });
      },
      (err) => {
        started = false; // Firestore stops after an error; try again on the next visit.
        set({ ...state, error: err });
      },
    );
  }
  const subscribe = (fn) => {
    listeners.add(fn);
    if (!started) start();
    return () => listeners.delete(fn);
  };
  return () => useSyncExternalStore(subscribe, () => state);
}

const newestFirst = (field) => (list) => [...list].sort((a, b) => timestampMs(b[field]) - timestampMs(a[field]));

export const useGames = liveList(gamesRef, newestFirst('createdAt'));
export const usePlayers = liveList(playersRef, newestFirst('lastUsedAt'));

export function usePlayerPhoto(name) {
  return usePlayers().data?.find((p) => p.id === playerDocId(name))?.photoUrl ?? null;
}

// Player id -> photo address, for everyone in one game.
export function useGamePhotos(game) {
  const people = usePlayers().data;
  return Object.fromEntries(game.players.map((p) => [p.id, people?.find((r) => r.id === playerDocId(p.name))?.photoUrl]));
}
