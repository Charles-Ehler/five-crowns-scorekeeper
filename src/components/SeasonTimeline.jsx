import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, listNames, summarizeGame } from '../lib/gameSummary.js';
import { playerKey } from '../lib/stats.js';
import { colorForName } from '../lib/suits.js';

const H = 230;
const PAD = { l: 34, r: 16, t: 16, b: 30 };
const STEP = 58;

// Every finished game left to right, each player's final total as a dot
// (lower is better, so the best scores sit at the top). Winners get a ring.
// With a player picked, their games join into a line. Each column opens its game.
export default function SeasonTimeline({ games, focus }) {
  const summaries = games.map((g) => ({ game: g, ...summarizeGame(g) }));
  const all = summaries.flatMap((s) => s.ranked.map((r) => r.total));
  const yMin = Math.min(...all);
  const yMax = Math.max(...all);
  const W = Math.max(340, PAD.l + PAD.r + STEP * Math.max(1, games.length - 1) + 24);
  const x = (i) => PAD.l + 12 + i * STEP;
  const y = (v) => PAD.t + ((v - yMin) / Math.max(1, yMax - yMin)) * (H - PAD.t - PAD.b);

  // Start at the newest games.
  const scroller = useRef(null);
  useLayoutEffect(() => {
    scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [games.length]);

  const line = summaries
    .map((s, i) => [i, s.ranked.find((e) => playerKey(e.player.name) === focus)])
    .filter(([, r]) => r)
    .map(([i, r]) => `${x(i)},${y(r.total).toFixed(1)}`);

  return (
    <div ref={scroller} role="region" aria-label="Final totals in every game" tabIndex={0} className="relative overflow-x-auto rounded-3xl bg-surface p-2">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: W, minWidth: '100%' }}>
        {[yMin, Math.round((yMin + yMax) / 2), yMax].map((t, i) => (
          <g key={i}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="stroke-line" />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className="fill-soft text-[11px]">{t}</text>
          </g>
        ))}
        {line.length > 1 && <polyline points={line.join(' ')} fill="none" strokeWidth="2.5" strokeLinejoin="round" className="stroke-fg" />}
        {summaries.map((s, i) => (
          <Link key={s.game.id} to={`/history/${s.game.id}`} viewTransition aria-label={`${formatDate(s.game.createdAt)}: ${listNames(s.winners.map((w) => w.player.name))} won with ${s.winners[0].total}`}>
            <rect x={x(i) - STEP / 2} width={STEP} height={H} rx="8" className="fill-transparent hover:fill-sunk" />
            {s.ranked.map((r) => (
              <circle
                key={r.player.id}
                cx={x(i)}
                cy={y(r.total)}
                r={r.place === 1 ? 6 : 4.5}
                fill={`var(--tone-${colorForName(r.player.name)})`}
                className={r.place === 1 ? 'stroke-fg' : 'stroke-surface'}
                strokeWidth={r.place === 1 ? 2.5 : 1}
                opacity={focus && focus !== playerKey(r.player.name) ? 0.25 : 1}
              >
                <title>{`${r.player.name}: ${r.total}`}</title>
              </circle>
            ))}
            <text x={x(i)} y={H - 10} textAnchor="middle" className="fill-soft text-[11px] font-semibold">{formatDate(s.game.createdAt, { month: 'short', day: 'numeric' })}</text>
          </Link>
        ))}
      </svg>
    </div>
  );
}
