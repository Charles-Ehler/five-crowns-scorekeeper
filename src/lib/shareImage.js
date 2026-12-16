import { RANK_INDEX } from './fiveCrowns.js';
import { listNames, summarizeGame } from './gameSummary.js';
import { flagOf } from './story.js';
import { seatColors } from './suits.js';

const W = 1080;
const ROW = 124;
const FLAG = 132;
const INK = '#1e1526';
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

// The result as a picture: the winner's room, the game's flag, everyone's
// card with their score.
export async function generateShareImage(game, photos = {}) {
  const { ranked, winners, margin } = summarizeGame(game);
  const colors = seatColors(game.players);
  const css = getComputedStyle(document.documentElement);
  const paint = (key) => css.getPropertyValue(`--color-${key}`).trim();
  const textOn = (key) => (key === 'star' ? INK : '#fff');
  // A canvas doesn't wait for web fonts by itself.
  await Promise.all([`600 40px ${SANS}`, `800 40px ${SANS}`].map((f) => document.fonts.load(f)));
  const images = Object.fromEntries(await Promise.all(ranked.map(async ({ player }) => [player.id, await loadPhoto(photos[player.id])])));

  const room = colors[winners[0].player.id];
  const top = 388 + FLAG;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = top + ROW * ranked.length;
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
  write('Five Crowns', 72, 108, `800 52px ${SANS}`, textOn(room));
  write(date, W - 72, 104, `600 32px ${SANS}`, textOn(room), 'right');
  const names = listNames(winners.map((w) => w.player.name));
  write(names, 68, 238, `800 140px ${SANS}`, textOn(room), 'left', W - 140);
  write(`${winners.length > 1 ? 'share the crown' : 'takes the crown'}${margin === null ? '' : `, ${margin} ahead`}`, 72, 320, `800 60px ${SANS}`, textOn(room), 'left', W - 144);

  // White edges keep every stripe and card clear of the room.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, top - FLAG - 6, W, canvas.height);
  flagOf(game).forEach((s, i) => {
    ctx.fillStyle = s ? paint(s.color) : '#ecebee';
    ctx.fillRect((i * W) / 11, top - FLAG, W / 11 + 1, FLAG);
    write(RANK_INDEX[i], ((i + 0.5) * W) / 11, top - 20, `800 44px ${SANS}`, s ? textOn(s.color) : INK, 'center');
  });
  ranked.forEach(({ player, total, place }, i) => {
    const y = top + ROW * i + 6;
    const mid = y + (ROW - 6) / 2;
    const color = colors[player.id];
    const text = textOn(color);
    ctx.fillStyle = paint(color);
    ctx.fillRect(0, y, W, ROW - 6);
    write(String(place), 72, mid + 20, `800 56px ${SANS}`, text);
    const photo = images[player.id];
    if (photo) ctx.drawImage(photo, photo.width * 0.14, 0, photo.width * 0.72, photo.height, 136, mid - 46, 66, 92);
    write(player.name, photo ? 232 : 140, mid + 20, `800 60px ${SANS}`, text, 'left', 600);
    write(String(total), W - 72, mid + 28, `800 84px ${SANS}`, text, 'right');
  });

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png'));
}
