import { Link } from 'react-router-dom';
import { formatDate } from '../lib/gameSummary.js';
import { colorForName } from '../lib/suits.js';

const W = 340;
const H = 170;
const PAD = { l: 34, r: 16, t: 18, b: 18 };
export const TREND_GAMES = 12;

// One player's last totals, oldest to newest, against their average. Lower
// is better, so up is better. Wins get a crown-gold dot. Dots open the game.
export default function TrendChart({ name, history, average }) {
  const games = history.slice(0, TREND_GAMES).reverse();
  const totals = [...games.map((g) => g.total), average];
  const yMin = Math.min(...totals);
  const yMax = Math.max(...totals);
  const x = (i) => PAD.l + (i / (games.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v) => PAD.t + ((v - yMin) / Math.max(1, yMax - yMin)) * (H - PAD.t - PAD.b);
  const tone = `var(--tone-${colorForName(name)})`;
  return (
    <div className="rounded-3xl bg-surface p-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <line x1={PAD.l} x2={W - PAD.r} y1={y(average)} y2={y(average)} className="stroke-soft" strokeDasharray="3 4" />
        <text x={PAD.l - 8} y={y(average) + 4} textAnchor="end" className="fill-soft text-[11px] font-bold">avg</text>
        {[yMin, yMax].filter((v) => Math.abs(y(v) - y(average)) > 14).map((v) => (
          <text key={v} x={PAD.l - 8} y={y(v) + 4} textAnchor="end" className="fill-soft text-[11px]">{v}</text>
        ))}
        <polyline points={games.map((g, i) => `${x(i).toFixed(1)},${y(g.total).toFixed(1)}`).join(' ')} fill="none" stroke={tone} strokeWidth="2.5" strokeLinejoin="round" />
        {games.map((g, i) => (
          <Link key={g.gameId} to={`/history/${g.gameId}`} viewTransition aria-label={`${formatDate(g.createdAt)}: ${g.total} points, ${g.won ? 'won' : `finished number ${g.placement}`}`}>
            <circle cx={x(i)} cy={y(g.total)} r="13" fill="transparent" />
            <circle cx={x(i)} cy={y(g.total)} r={g.won ? 6.5 : 4.5} fill={g.won ? 'var(--color-gold)' : tone} className={g.won ? 'stroke-fg' : 'stroke-surface'} strokeWidth="2" />
          </Link>
        ))}
      </svg>
    </div>
  );
}
