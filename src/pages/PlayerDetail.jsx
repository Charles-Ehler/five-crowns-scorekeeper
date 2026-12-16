import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, Loader2, X } from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import CourtCard from '../components/CourtCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loading, { Trouble } from '../components/Loading.jsx';
import PhotoCropModal from '../components/PhotoCropModal.jsx';
import { CrownPip } from '../components/Pip.jsx';
import RecordCard from '../components/RecordCard.jsx';
import { ConfirmSheet } from '../components/Sheet.jsx';
import TrendChart, { TREND_GAMES } from '../components/TrendChart.jsx';
import { useGames, usePlayerPhoto } from '../hooks/useLive.js';
import { wildRankWordForRound } from '../lib/fiveCrowns.js';
import { formatDate } from '../lib/gameSummary.js';
import { getCroppedImageBlob } from '../lib/imageCrop.js';
import { removePlayerPhoto, uploadPlayerPhoto } from '../lib/photos.js';
import { computeStats, playerKey } from '../lib/stats.js';

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function Section({ title, hint, children }) {
  return (
    <section>
      <div className="mb-3">
        <h2 className="font-display text-2xl">{title}</h2>
        {hint && <p className="text-soft">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Stat({ value, label }) {
  return (
    <div className="flex flex-col-reverse px-4 py-4">
      <dt className="text-sm text-soft">{label}</dt>
      <dd className="text-4xl font-extrabold leading-none">{value}</dd>
    </div>
  );
}

export default function PlayerDetail() {
  const { playerName: decodedName } = useParams(); // already decoded by the router
  const { data: games, error } = useGames();
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState(null);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const fileInputRef = useRef(null);
  const photoUrl = usePlayerPhoto(decodedName);

  const stats = useMemo(() => (games ? computeStats(games) : null), [games]);

  function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again later
    if (!file) return;
    setPhotoError(null);
    setCropImageSrc(URL.createObjectURL(file));
  }

  function handleCropCancel() {
    URL.revokeObjectURL(cropImageSrc);
    setCropImageSrc(null);
  }

  async function handleCropConfirm(croppedAreaPixels) {
    const src = cropImageSrc;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const croppedBlob = await getCroppedImageBlob(src, croppedAreaPixels);
      await uploadPlayerPhoto(decodedName, croppedBlob);
    } catch {
      setPhotoError('The photo didn’t save. Check the Wi-Fi and try again.');
    } finally {
      URL.revokeObjectURL(src);
      setCropImageSrc(null);
      setPhotoBusy(false);
    }
  }

  async function handlePhotoRemove() {
    setRemovingPhoto(false);
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      await removePlayerPhoto(decodedName);
    } catch {
      setPhotoError('The photo wasn’t removed. Check the Wi-Fi and try again.');
    } finally {
      setPhotoBusy(false);
    }
  }

  const backLink = <Link to="/stats" viewTransition className="inline-flex min-h-11 items-center gap-1.5 font-bold"><ArrowLeft size={18} />Stats</Link>;

  if (!stats) return error ? <Trouble title="Stats won’t load" /> : <Loading label="Counting crowns" />;

  const player = stats.players.find((p) => playerKey(p.name) === playerKey(decodedName));

  if (!player) {
    return (
      <div className="px-4 md:px-6">
        {backLink}
        <EmptyState title={decodedName} message="No finished games yet. Their page fills in after the first one." />
      </div>
    );
  }

  const winRate = player.gamesPlayed ? Math.round((player.wins / player.gamesPlayed) * 100) : 0;
  const outRate = Math.round(player.outRate * 100);
  const placementCounts = [];
  player.history.forEach((g) => {
    placementCounts[g.placement - 1] = (placementCounts[g.placement - 1] ?? 0) + 1;
  });
  const maxPlacementCount = Math.max(1, ...Array.from(placementCounts, (c) => c ?? 0));

  // Every opponent they've shared a finished game with, busiest rivalry first.
  const rivals = stats.pairs
    .filter((pair) => pair.names.some((n) => playerKey(n) === playerKey(player.name)))
    .map((pair) => {
      const opponent = pair.names.find((n) => playerKey(n) !== playerKey(player.name));
      const mine = pair.wins.find((w) => playerKey(w.name) === playerKey(player.name))?.wins ?? 0;
      const theirs = pair.wins.find((w) => playerKey(w.name) === playerKey(opponent))?.wins ?? 0;
      return { opponent, mine, theirs, games: pair.games };
    })
    .sort((a, b) => b.games - a.games || b.theirs - b.mine - (a.theirs - a.mine));
  const toughest = [...rivals].filter((r) => r.theirs > r.mine).sort((a, b) => b.theirs - b.mine - (a.theirs - a.mine))[0];

  const records = [];
  if (player.bestGame) {
    records.push({ label: 'Best game', value: player.bestGame.total, unit: 'points', gameId: player.bestGame.gameId, createdAt: player.bestGame.createdAt, suit: 'club' });
  }
  if (player.worstGame && player.gamesPlayed > 1) {
    records.push({ label: 'Roughest game', value: player.worstGame.total, unit: 'points', gameId: player.worstGame.gameId, createdAt: player.worstGame.createdAt, suit: 'spade' });
  }
  if (player.worstRound) {
    records.push({ label: 'Roughest hand', value: player.worstRound.score, unit: 'points', note: wildRankWordForRound(player.worstRound.roundNumber), gameId: player.worstRound.gameId, createdAt: player.worstRound.createdAt, suit: 'heart' });
  }
  if (player.roundsOut) {
    records.push({ label: 'Went out', value: player.roundsOut, unit: player.roundsOut === 1 ? 'hand' : 'hands', note: `${outRate}% of hands`, suit: 'diamond' });
  }
  if (player.longestStreak >= 2) {
    records.push({ label: 'Longest streak', value: player.longestStreak, unit: 'wins in a row', suit: 'star' });
  }
  if (player.improvement !== null && player.improvement > 0) {
    records.push({ label: 'On the rise', value: player.improvement.toFixed(1), unit: 'points better lately', note: 'Last 3 games vs overall', suit: 'club' });
  }

  const summary =
    player.wins === 0
      ? `Still chasing a first crown after ${player.gamesPlayed} ${player.gamesPlayed === 1 ? 'game' : 'games'}.`
      : `${player.wins} ${player.wins === 1 ? 'crown' : 'crowns'} in ${player.gamesPlayed} ${player.gamesPlayed === 1 ? 'game' : 'games'}.`;

  return (
    <div className="space-y-10 px-4 pb-10 pt-1 md:px-6">
      <div>
        {backLink}
        <header className="mt-2 flex items-center gap-6 md:gap-9">
          <div className="relative shrink-0">
            <CourtCard name={player.name} className="text-[14px] md:text-[19px]" />
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={photoBusy} aria-label={photoUrl ? 'Change photo' : 'Add a photo'} className="press absolute -bottom-3 -right-3 flex h-12 w-12 items-center justify-center rounded-full bg-fg text-canvas ring-4 ring-canvas">
              {photoBusy ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-4xl leading-[0.95] [overflow-wrap:anywhere] md:text-6xl">{player.name}</h1>
            <p className="mt-2 text-lg">{summary}</p>
            {player.currentStreak >= 2 && <p className="mt-1 font-bold text-gold-text">{player.currentStreak} wins in a row right now.</p>}
            {photoUrl && !photoBusy && <button type="button" onClick={() => setRemovingPhoto(true)} className="press mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-soft"><X size={15} />Remove photo</button>}
            {photoError && <p role="alert" className="mt-2 font-semibold text-[var(--tone-heart)]">{photoError}</p>}
          </div>
        </header>
        <dl className="mt-8 grid grid-cols-2 rounded-3xl bg-surface sm:grid-cols-4">
          <Stat value={player.wins} label={player.wins === 1 ? 'crown' : 'crowns'} />
          <Stat value={`${winRate}%`} label="of games won" />
          <Stat value={player.average.toFixed(1)} label="points a game" />
          <Stat value={`${outRate}%`} label="of hands gone out" />
        </dl>
      </div>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-6">
        {player.history.length >= 2 && (
          <Section title="Lately" hint={`${player.history.length > TREND_GAMES ? `Last ${TREND_GAMES} games` : 'Every game'}. The higher the dot, the better the score. Gold dots are wins.`}>
            <TrendChart name={player.name} history={player.history} average={player.average} />
          </Section>
        )}
        {placementCounts.length > 1 && (
          <Section title="Where they finish" hint={`Across ${player.gamesPlayed} games.`}>
            <ol className="flex h-[12.5rem] items-end gap-3 rounded-3xl bg-surface p-4">
              {Array.from(placementCounts, (c) => c ?? 0).map((count, i) => (
                <li key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xl font-extrabold tabular-nums">{count}</span>
                  <span className={`w-full rounded-t-lg ${i === 0 ? 'bg-gold' : 'bg-soft'}`} style={{ height: `${Math.max(4, (count / maxPlacementCount) * 100)}px` }} />
                  <span className="text-sm font-semibold text-soft">{ordinal(i + 1)}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}
      </div>

      {rivals.length > 0 && (
        <Section title="Rivals" hint={toughest ? `${toughest.opponent} is the toughest, ahead ${toughest.theirs} to ${toughest.mine}.` : 'Wins against each person, in games they both played.'}>
          <ul className="grid overflow-hidden rounded-3xl bg-surface sm:grid-cols-2">
            {rivals.map((r) => (
              <li key={r.opponent}>
                <Link to={`/stats/${encodeURIComponent(r.opponent)}`} viewTransition className="press flex min-h-16 items-center gap-3 px-4 py-2 -outline-offset-4">
                  <Avatar name={r.opponent} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold leading-tight">{r.opponent}</span>
                    <span className="text-sm text-soft">{r.mine > r.theirs ? 'Ahead' : r.mine < r.theirs ? 'Behind' : 'Even'} over {r.games} {r.games === 1 ? 'game' : 'games'}</span>
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums">{r.mine}–{r.theirs}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {records.length > 0 && (
        <Section title="Personal bests and worsts">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {records.map((r) => <li key={r.label}><RecordCard {...r} /></li>)}
          </ul>
        </Section>
      )}

      <Section title="Every game">
        <ul className="overflow-hidden rounded-3xl bg-surface">
          {player.history.map((g) => (
            <li key={g.gameId} className="border-b border-line last:border-0">
              <Link to={`/history/${g.gameId}`} viewTransition className="press flex min-h-16 items-center gap-3 px-4 py-2 -outline-offset-4">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${g.won ? 'bg-gold text-ink' : 'bg-sunk'}`}>
                  {g.won ? <><CrownPip className="h-5 w-5" /><span className="sr-only">Won</span></> : ordinal(g.placement)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold leading-tight">With {g.opponentNames.join(', ') || 'nobody'}</span>
                  <span className="text-sm text-soft">{formatDate(g.createdAt, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </span>
                <span className="text-2xl font-extrabold tabular-nums">{g.total}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {cropImageSrc && <PhotoCropModal imageSrc={cropImageSrc} onCancel={handleCropCancel} onConfirm={handleCropConfirm} />}
      {removingPhoto && <ConfirmSheet title="Remove this photo?" message="It goes from every device. You can add a new one any time." confirmLabel="Remove" onConfirm={handlePhotoRemove} onClose={() => setRemovingPhoto(false)} />}
    </div>
  );
}
