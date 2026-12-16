// Named JSON import: only `version` ends up in the bundle, and Vite hot-reloads
// it when `npm version` bumps package.json, so the number is never stale.
import { useLayoutEffect, useRef } from 'react';
import { version } from '../package.json';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Moon, ScrollText, Spade, Sun, Trophy, Volume2, VolumeX } from 'lucide-react';
import { PageGuard } from './components/Loading.jsx';
import { CrownPip } from './components/Pip.jsx';
import { useDarkMode } from './hooks/useDarkMode.js';
import { useFeedback } from './lib/feedback.js';
import { CURRENT_GAME_KEY } from './lib/storageKeys.js';
import GameDetail from './pages/GameDetail.jsx';
import History from './pages/History.jsx';
import LiveGame from './pages/LiveGame.jsx';
import NewGame from './pages/NewGame.jsx';
import PlayerDetail from './pages/PlayerDetail.jsx';
import Stats from './pages/Stats.jsx';

const TABS = [
  { to: '/play', label: 'Play', Icon: Spade },
  { to: '/history', label: 'History', Icon: ScrollText },
  { to: '/stats', label: 'Stats', Icon: Trophy },
];

// Back to the game this device was in the middle of, or a new one.
function PlayTab() {
  const current = localStorage.getItem(CURRENT_GAME_KEY);
  return <Navigate to={current ? `/play/${current}` : '/play/new'} replace />;
}

const round = 'press btn-ghost flex h-11 w-11 items-center justify-center rounded-full';

export default function App() {
  const { theme, toggleTheme } = useDarkMode();
  const feedback = useFeedback();
  const location = useLocation();
  const scroller = useRef(null);
  useLayoutEffect(() => {
    scroller.current.scrollTop = 0;
  }, [location.pathname]);

  return (
    <div className="room flex h-dvh flex-col overflow-hidden">
      <header style={{ viewTransitionName: 'app-header' }} className="z-30 shrink-0 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[max(0.4rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-1.5 md:px-6">
          <Link to="/play" className="flex min-h-11 items-center gap-2 font-display text-2xl leading-none">
            <CrownPip className="h-6 w-6" />
            Five Crowns
          </Link>
          <span className="text-xs opacity-80">{version}</span>
          <nav aria-label="Main" className="ml-auto hidden gap-1 md:flex">
            {TABS.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} viewTransition className={({ isActive }) => `press flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold ${isActive ? 'btn-ghost' : ''}`}>
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex gap-2 md:ml-2">
            <button type="button" onClick={feedback.toggle} aria-pressed={feedback.enabled} aria-label="Sounds" title="Sounds" className={round}>
              {feedback.enabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
            <button type="button" onClick={toggleTheme} aria-pressed={theme === 'dark'} aria-label="Dark mode" title="Dark mode" className={round}>
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>
        </div>
      </header>

      <main ref={scroller} className="relative flex-1 overflow-y-auto overflow-x-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <div key={location.pathname} className="page-in mx-auto w-full max-w-6xl">
          <PageGuard>
          <Routes location={location}>
            <Route path="/play" element={<PlayTab />} />
            <Route path="/play/new" element={<NewGame />} />
            <Route path="/play/:gameId" element={<LiveGame />} />
            <Route path="/history" element={<History />} />
            <Route path="/history/:gameId" element={<GameDetail />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/stats/:playerName" element={<PlayerDetail />} />
            <Route path="*" element={<Navigate to="/play" replace />} />
          </Routes>
          </PageGuard>
        </div>
      </main>

      <nav aria-label="Main" style={{ viewTransitionName: 'tabs' }} className="z-30 shrink-0 bg-surface pb-[env(safe-area-inset-bottom)] text-fg md:hidden">
        <div className="grid h-16 grid-cols-3">
          {TABS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} viewTransition className={({ isActive }) => `press flex flex-col items-center justify-center gap-1 text-xs -outline-offset-4 ${isActive ? 'font-extrabold' : 'font-semibold text-soft'}`}>
              {({ isActive }) => (
                <>
                  <Icon size={22} fill={isActive ? 'currentColor' : 'none'} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
