import { useLayoutEffect } from 'react';

// Keeps the phone's status bar the same color as the app behind it.
export function matchStatusBar() {
  const probe = getComputedStyle(document.documentElement);
  const stage = document.documentElement.dataset.stage;
  const color = stage && stage !== 'star' && document.documentElement.classList.contains('dark') ? '#150f1c' : probe.getPropertyValue(stage ? `--color-${stage}` : '--canvas');
  document.querySelector('meta[name="theme-color"]').content = color.trim();
}

// Floods the whole screen with a suit color while the screen that asked for
// it is showing.
export function useStage(color) {
  useLayoutEffect(() => {
    if (!color) return undefined; // still loading, or nobody to dress it for
    document.documentElement.dataset.stage = color;
    matchStatusBar();
    return () => {
      delete document.documentElement.dataset.stage;
      matchStatusBar();
    };
  }, [color]);
}
