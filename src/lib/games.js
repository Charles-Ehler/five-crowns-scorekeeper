import { collection, doc, onSnapshot, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase.js';
import { cleanName, correctHand, createPlayerId, recordHand, seatPlayer, undoHand, unseatPlayer } from './fiveCrowns.js';
import { playerDocId } from './stats.js';
import { CURRENT_GAME_KEY } from './storageKeys.js';

export const GAMES_COLLECTION = 'fiveCrowns_games';
export const PLAYERS_COLLECTION = 'fiveCrowns_players';
export const MAX_NAME_LENGTH = 40; // the database rules refuse longer names

// --- Practice games -------------------------------------------------------
// A practice game lives only on this device (localStorage), never in
// Firestore, so it can't reach History, Stats, or the recent-players list.
// Every game function below checks the id and routes here, so the live game
// screen works identically for both.
const PRACTICE_PREFIX = 'practice-';
const PRACTICE_KEY = 'fiveCrowns_practiceGame';
const practiceListeners = new Set();

export function isPracticeGame(gameId) {
  return typeof gameId === 'string' && gameId.startsWith(PRACTICE_PREFIX);
}

// Timestamps are stored as epoch ms and handed out with the same
// toDate()/toMillis() shape Firestore Timestamps have.
function hydratePractice(raw) {
  if (!raw) return null;
  const ts = (ms) => (ms == null ? null : { toDate: () => new Date(ms), toMillis: () => ms });
  return { ...raw, createdAt: ts(raw.createdAt), updatedAt: ts(raw.updatedAt), completedAt: ts(raw.completedAt) };
}

function readPractice(gameId) {
  try {
    const raw = JSON.parse(localStorage.getItem(PRACTICE_KEY));
    return raw?.id === gameId ? raw : null;
  } catch {
    return null;
  }
}

function writePractice(raw) {
  localStorage.setItem(PRACTICE_KEY, JSON.stringify(raw));
  practiceListeners.forEach((fn) => fn(raw));
}

// --- Shared game access ----------------------------------------------------

// onChange(game, live): game is null only when the server says it's gone.
// live is false while disconnected, when what's on screen may be behind.
export function subscribeToGame(gameId, onChange, onError) {
  if (isPracticeGame(gameId)) {
    const listener = (raw) => onChange(raw?.id === gameId ? hydratePractice(raw) : null, true);
    practiceListeners.add(listener);
    onChange(hydratePractice(readPractice(gameId)), true);
    return () => practiceListeners.delete(listener);
  }
  return onSnapshot(
    doc(db, GAMES_COLLECTION, gameId),
    // Without this, coming back online sends no event unless the game changed.
    { includeMetadataChanges: true },
    (snap) => {
      const live = !snap.metadata.fromCache;
      // With no connection Firestore reports "doesn't exist" for anything it
      // hasn't loaded yet. That is not the same as a deleted game.
      if (!snap.exists() && !live) return;
      onChange(snap.exists() ? { id: snap.id, ...snap.data() } : null, live);
    },
    onError,
  );
}

const OFFLINE = 'No connection';
async function transact(fn) {
  // Firestore retries for several seconds before giving up; when the device
  // already knows it's offline, say so right away.
  if (navigator.onLine === false) throw new Error(OFFLINE);
  try {
    await runTransaction(db, fn);
  } catch (err) {
    if (err?.code === 'unavailable' || /offline/i.test(err?.message ?? '')) throw new Error(OFFLINE, { cause: err });
    if (err?.code === 'permission-denied') throw new Error('The database refused the change', { cause: err });
    throw err;
  }
}

// Runs change(game) against the game as it is right now and saves what it
// returns. Real games go through a transaction, so two devices can't
// interleave.
async function updateGame(gameId, change) {
  const stamped = (game, update, now) => ({
    ...update,
    updatedAt: now,
    completedAt: update.status === 'complete' ? (game.completedAt ?? now) : null,
  });
  if (isPracticeGame(gameId)) {
    const raw = readPractice(gameId);
    if (!raw) throw new Error('This practice game has ended');
    const update = change(raw);
    if (update) writePractice({ ...raw, ...stamped(raw, update, Date.now()) });
    return;
  }
  const ref = doc(db, GAMES_COLLECTION, gameId);
  await transact(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('This game was deleted');
    const update = change(snap.data());
    if (update) tx.update(ref, stamped(snap.data(), update, serverTimestamp()));
  });
}

export const newGameId = createPlayerId;

// `id` comes from the caller and stays the same when they tap again after a
// failure, so a retry can never leave two copies of one game.
export async function createGame(id, playerNames, { practice = false } = {}) {
  const names = playerNames.map(cleanName);
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw new Error('Each player needs a different name');
  // Ids start with the seat so colors match the ones shown on New Game.
  const game = { players: names.map((name, i) => ({ id: `${i}-${createPlayerId()}`, name })), rounds: [], currentRound: 1, status: 'in_progress', winnerIds: [], completedAt: null };
  if (practice) {
    const practiceId = `${PRACTICE_PREFIX}${id}`;
    writePractice({ id: practiceId, ...game, createdAt: Date.now(), updatedAt: Date.now() });
    return practiceId;
  }
  const ref = doc(db, GAMES_COLLECTION, id);
  await transact(async (tx) => {
    if ((await tx.get(ref)).exists()) return;
    tx.set(ref, { ...game, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
  names.forEach(saveRecentPlayerName);
  return id;
}

export async function addPlayerToGame(gameId, name, fillMode = 'highest') {
  await updateGame(gameId, (game) => seatPlayer(game, name, fillMode));
  if (!isPracticeGame(gameId)) saveRecentPlayerName(name);
}
export const removePlayerFromGame = (gameId, playerId) => updateGame(gameId, (game) => unseatPlayer(game, playerId));
export const saveHand = (gameId, roundNumber, scores) => updateGame(gameId, (game) => recordHand(game, roundNumber, scores));
export const editHand = (gameId, roundNumber, scores, opened) => updateGame(gameId, (game) => correctHand(game, roundNumber, scores, opened));
export const undoLastHand = (gameId, expected) => updateGame(gameId, (game) => undoHand(game, expected));

export function endPracticeGame(gameId) {
  if (readPractice(gameId)) localStorage.removeItem(PRACTICE_KEY);
  if (localStorage.getItem(CURRENT_GAME_KEY) === gameId) localStorage.removeItem(CURRENT_GAME_KEY);
  practiceListeners.forEach((fn) => fn(null));
}

// Only unfinished games. The database rules refuse the rest too.
export async function deleteGame(gameId) {
  const ref = doc(db, GAMES_COLLECTION, gameId);
  await transact(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    if (snap.data().status === 'complete') throw new Error('This game was just finished, so it stays');
    tx.delete(ref);
  });
  if (localStorage.getItem(CURRENT_GAME_KEY) === gameId) localStorage.removeItem(CURRENT_GAME_KEY);
}

// Only feeds the "who's playing" list, so it never holds up or fails a game.
function saveRecentPlayerName(name) {
  const trimmed = cleanName(name);
  setDoc(doc(db, PLAYERS_COLLECTION, playerDocId(trimmed)), { name: trimmed, lastUsedAt: serverTimestamp() }, { merge: true }).catch(() => {});
}

export const gamesRef = () => collection(db, GAMES_COLLECTION);
export const playersRef = () => collection(db, PLAYERS_COLLECTION);
