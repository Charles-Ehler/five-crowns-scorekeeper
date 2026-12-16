import { listNames, summarizeGame } from './gameSummary.js';
import { seatColors } from './suits.js';

const W = 1080;
const ROW = 108;
const INK = '#1e1526';
const DISPLAY = '"Grenze Gotisch", Georgia, serif';
const SANS = '"Schibsted Grotesk", system-ui, sans-serif';

// Photos live on another site. If it won't let a canvas read them, drawing
// one would make the picture impossible to save, so it falls back to a letter.
const loadPhoto = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 2500);
    img.src = src;
    return undefined;
  });

// The result as a picture: the winner's room, their name, everyone's scores.
export async function generateShareImage(game, photos = {}) {
  const { ranked, winners, margin } = summarizeGame(game);
  const colors = seatColors(game.players);
  const css = getComputedStyle(document.documentElement);
  const paint = (key) => css.getPropertyValue(`--color-${key}`).trim();
  const textOn = (key) => (key === 'star' ? INK : '#fff');
  // A canvas doesn't wait for web fonts by itself.
  await Promise.all([`600 90px ${DISPLAY}`, `800 40px ${SANS}`].map((f) => document.fonts.load(f)));
  const images = Object.fromEntries(await Promise.all(ranked.map(async ({ player }) => [player.id, await loadPhoto(photos[player.id])])));

  const room = colors[winners[0].player.id];
  const top = 400;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = top + ROW * ranked.length + 72;
  const ctx = canvas.getContext('2d');
  const write = (text, x, y, font, color, align = 'left', maxWidth) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(text, x, y, maxWidth);
  };

  ctx.fillStyle = paint(room);
  ctx.fillRect(0, 0, W, canvas.height);
  const date = (game.completedAt ?? game.createdAt)?.toDate?.().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) ?? '';
  write('Five Crowns', 72, 108, `600 52px ${DISPLAY}`, textOn(room));
  write(date, W - 72, 104, `600 32px ${SANS}`, textOn(room), 'right');
  const names = listNames(winners.map((w) => w.player.name));
  write(names, 68, 238, `600 140px ${DISPLAY}`, textOn(room), 'left', W - 140);
  write(`${winners.length > 1 ? 'share the crown' : 'takes the crown'}${margin === null ? '' : `, ${margin} ahead`}`, 72, 320, `600 60px ${DISPLAY}`, textOn(room), 'left', W - 144);

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(48, top, W - 96, ROW * ranked.length + 24, 40);
  ctx.fill();
  ranked.forEach(({ player, total, place }, i) => {
    const mid = top + 12 + ROW * i + ROW / 2;
    write(String(place), 96, mid + 14, `800 40px ${SANS}`, '#625871');
    const color = colors[player.id];
    ctx.save();
    ctx.beginPath();
    ctx.arc(196, mid, 38, 0, Math.PI * 2);
    ctx.fillStyle = paint(color);
    ctx.fill();
    ctx.clip();
    if (images[player.id]) ctx.drawImage(images[player.id], 158, mid - 38, 76, 76);
    else write(player.name.trim().charAt(0).toUpperCase(), 196, mid + 14, `800 40px ${SANS}`, textOn(color), 'center');
    ctx.restore();
    write(player.name, 260, mid + 15, `700 44px ${SANS}`, INK, 'left', 560);
    write(String(total), W - 96, mid + 22, `800 64px ${SANS}`, INK, 'right');
  });

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png'));
}
