import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ChevronRight, Dices, Plus, X } from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import CourtCard from '../components/CourtCard.jsx';
import { appCheckEnabled } from '../firebase.js';
import { useGames, usePlayers } from '../hooks/useLive.js';
import { useMedia } from '../hooks/useMedia.js';
import { useSlow } from '../hooks/useSlow.js';
import { cleanName, MAX_PLAYERS, MIN_PLAYERS, wildRankWordForRound } from '../lib/fiveCrowns.js';
import { timestampMs } from '../lib/gameSummary.js';
import { createGame, MAX_NAME_LENGTH, newGameId } from '../lib/games.js';
import { playerKey } from '../lib/stats.js';
import { colorVar, onColorVar, suitForRound } from '../lib/suits.js';

const RECENT = 12;
const ACTIVE_MS = 12 * 60 * 60 * 1000;

// Games being played right now, on any device. This is how a second phone
// joins: no code, no link, just tap.
function LiveNow({ games }) {
  const [openedAt] = useState(() => Date.now());
  const live = (games ?? []).filter((g) => g.status === 'in_progress' && openedAt - timestampMs(g.updatedAt) < ACTIVE_MS);
  if (!live.length) return null;
  return (
    <section>
      <h2 className="mb-2 font-display text-2xl">At the table now</h2>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {live.map((g) => {
          const suit = suitForRound(g.currentRound);
          return (
            <li key={g.id}>
              <Link to={`/play/${g.id}`} className="press flex items-center gap-3 rounded-2xl p-4" style={{ background: colorVar(suit), color: onColorVar(suit) }}>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl leading-tight">{wildRankWordForRound(g.currentRound)} are wild</span>
                  <span className="block truncate">{g.players.map((p) => p.name).join(', ')}</span>
                </span>
                <span className="flex items-center font-bold">Join<ChevronRight size={20} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function NewGame() {
  const navigate = useNavigate();
  const { data: games } = useGames();
  const { data: players, error: playersError } = usePlayers();
  // A rematch arrives with everyone already seated.
  const [names, setNames] = useState(useLocation().state?.names ?? []);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [gameId] = useState(newGameId);
  const inputRef = useRef(null);
  const wide = useMedia('(min-width: 768px)');
  const slow = useSlow(players === undefined);

  const recent = (players ?? []).slice(0, RECENT);
  const seatOf = (name) => names.findIndex((n) => playerKey(n) === playerKey(name));
  const full = names.length >= MAX_PLAYERS;
  const canStart = names.length >= MIN_PLAYERS;
  const lastGame = games?.find((g) => g.status === 'complete');
  const lastNames = lastGame?.players.map((p) => p.name);

  function toggle(name) {
    setProblem(null);
    const at = seatOf(name);
    if (at !== -1) setNames(names.filter((_, i) => i !== at));
    else if (!full) setNames([...names, name]);
  }
  function addTyped(e) {
    e.preventDefault();
    const name = cleanName(typed);
    if (!name) return;
    if (seatOf(name) !== -1) return setProblem(`${name} is already seated. Add a last initial so their stats stay separate.`);
    if (full) return setProblem(`The table is full at ${MAX_PLAYERS}.`);
    setNames([...names, recent.find((r) => playerKey(r.name) === playerKey(name))?.name ?? name]);
    setTyped('');
    setProblem(null);
    return inputRef.current?.focus();
  }
  function move(i, by) {
    const next = [...names];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setNames(next);
  }
  // Like cutting for the deal: someone random goes first, neighbors stay put.
  function cutForDeal() {
    const by = 1 + Math.floor(Math.random() * (names.length - 1));
    setNames([...names.slice(by), ...names.slice(0, by)]);
  }

  async function start(practice) {
    setBusy(true);
    setProblem(null);
    const fallback = recent.length >= 4 ? recent.slice(0, 4).map((r) => r.name) : ['Player 1', 'Player 2', 'Player 3', 'Player 4'];
    try {
      navigate(`/play/${await createGame(gameId, canStart ? names : fallback, { practice })}`);
    } catch (err) {
      setProblem(`${err.message}. The game didn’t start. Your table is still here, so just try again.`);
      setBusy(false);
    }
  }

  const go = (
    <div className="space-y-2">
      {problem && <p role="alert" className="rounded-xl bg-heart px-4 py-3 font-semibold text-white">{problem}</p>}
      <button type="button" onClick={() => start(false)} disabled={!canStart || busy} className="btn btn-solid min-h-14 w-full text-lg disabled:!bg-sunk disabled:!text-soft disabled:!opacity-100">
        {busy ? 'Dealing…' : canStart ? `Deal ${names.length} players in` : names.length ? 'Seat one more to start' : 'Seat two or more to start'}
      </button>
    </div>
  );

  return (
    <div className="space-y-8 px-4 pb-32 pt-2 md:px-6 md:pb-10">
      <LiveNow games={games} />

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_20rem] md:items-start lg:grid-cols-[minmax(0,1fr)_23rem]">
        <section>
          <h1 className="font-display text-4xl leading-none md:text-6xl">Who’s playing?</h1>
          <p className="mt-2 text-soft">Tap people in the order they’re sitting.</p>
          {names.length === 0 && lastNames && (
            <button type="button" onClick={() => setNames([...lastNames.slice(1), lastNames[0]])} className="press mt-4 block min-h-14 w-full rounded-2xl bg-sunk px-4 py-2 text-left sm:w-auto">
              <span className="block font-bold">Same as last time</span>
              <span className="block text-sm text-soft">{lastNames.join(', ')}</span>
            </button>
          )}

          {players === undefined ? (
            <p className="mt-6 text-soft" role="status">
              {slow || playersError ? 'The player list isn’t loading. Check the Wi-Fi. You can still type names.' : 'Finding your players…'}
            </p>
          ) : (
            <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(5.6rem,1fr))] gap-x-3 gap-y-5">
              {recent.map((r) => {
                const seat = seatOf(r.name);
                const seated = seat !== -1;
                return (
                  <li key={r.id} className="flex justify-center">
                    <button type="button" onClick={() => toggle(r.name)} disabled={full && !seated} aria-pressed={seated} className="press group relative flex w-full flex-col items-center rounded-xl disabled:opacity-40">
                      <span className={`transition-transform duration-200 ease-out ${seated ? '-translate-y-1' : ''}`}>
                        <CourtCard name={r.name} className="text-[11px]" />
                      </span>
                      {seated && <span className="absolute left-1/2 top-[4.7rem] flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-stock text-xl font-extrabold text-ink">{seat + 1}</span>}
                      <span className="mt-2 line-clamp-2 w-full break-words text-center text-lg font-bold leading-tight">{r.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <form onSubmit={addTyped} className="mt-6 flex max-w-md gap-2">
            <input ref={inputRef} value={typed} maxLength={MAX_NAME_LENGTH} onChange={(e) => setTyped(e.target.value)} placeholder="Someone new" aria-label="Name of someone new" autoComplete="off" autoCapitalize="words" enterKeyHint="done" className="h-12 min-w-0 flex-1 rounded-xl bg-sunk px-4 font-semibold placeholder:font-normal placeholder:text-soft" />
            <button type="submit" disabled={!typed.trim()} className="btn btn-quiet"><Plus size={18} />Seat</button>
          </form>
        </section>

        <section className="rounded-3xl bg-surface p-4 md:sticky md:top-2">
          <div className="flex min-h-11 items-center justify-between gap-2">
            <h2 className="font-display text-2xl">Deal order</h2>
            {names.length > 1 && <button type="button" onClick={cutForDeal} className="press flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold"><Dices size={18} />Random dealer</button>}
          </div>
          {names.length === 0 ? (
            <p className="py-2 text-soft">Nobody’s seated yet. The first person you tap deals first.</p>
          ) : (
            <ol className="mt-1">
              {names.map((name, i) => (
                <li key={playerKey(name)} className="flex min-h-14 items-center gap-3 border-b border-line last:border-0">
                  <Avatar name={name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold leading-tight">{name}</span>
                    {i === 0 && <span className="block text-sm text-soft">Deals first</span>}
                  </span>
                  <span className="flex">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${name} up`} className="press flex h-11 w-10 items-center justify-center disabled:opacity-25"><ArrowUp size={18} /></button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === names.length - 1} aria-label={`Move ${name} down`} className="press flex h-11 w-10 items-center justify-center disabled:opacity-25"><ArrowDown size={18} /></button>
                    <button type="button" onClick={() => toggle(name)} aria-label={`Unseat ${name}`} className="press flex h-11 w-10 items-center justify-center"><X size={18} /></button>
                  </span>
                </li>
              ))}
            </ol>
          )}
          {wide && <div className="mb-2 mt-4">{go}</div>}
          <button type="button" onClick={() => start(true)} disabled={busy} className="press mt-3 min-h-11 w-full text-left text-sm disabled:opacity-40">
            <span className="block font-bold underline underline-offset-4">Play a practice game</span>
            <span className="mt-1 block text-soft">{canStart ? 'With this table.' : 'With four people picked for you.'} Never saved to History or Stats.</span>
          </button>
        </section>
      </div>

      {appCheckEnabled && (
        <p className="text-xs text-soft">
          Protected by reCAPTCHA. The Google <a href="https://policies.google.com/privacy" className="underline">Privacy Policy</a> and <a href="https://policies.google.com/terms" className="underline">Terms of Service</a> apply.
        </p>
      )}

      {!wide && <div className="dock">{go}</div>}
    </div>
  );
}
