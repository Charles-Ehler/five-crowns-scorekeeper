import { useSyncExternalStore } from 'react';

// Sounds and buzzes, one switch for both, off until someone turns it on:
// nothing should beep unprompted at a real table. Tones are synthesized, so
// there are no audio files. iPhones have no web vibration, they just play.
const KEY = 'fiveCrowns_feedbackEnabled';
const listeners = new Set();
const isOn = () => localStorage.getItem(KEY) === 'true';

export function useFeedback() {
  const enabled = useSyncExternalStore((fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, isOn);
  return {
    enabled,
    toggle: () => {
      localStorage.setItem(KEY, String(!enabled));
      listeners.forEach((fn) => fn());
      if (!enabled) cue('saved');
    },
  };
}

let ctx = null;
function tone(freq, delay, length) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  ctx ??= new AudioContextClass();
  if (ctx.state === 'suspended') ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const start = ctx.currentTime + delay;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

const CUES = {
  saved: { notes: [[392, 0, 0.18], [587.33, 0.08, 0.3]], buzz: 15 },
  finished: { notes: [[392, 0, 0.2], [523.25, 0.13, 0.2], [659.25, 0.26, 0.2], [783.99, 0.39, 0.7]], buzz: [30, 60, 30, 60, 60] },
};

export function cue(name) {
  if (!isOn()) return;
  CUES[name].notes.forEach((n) => tone(...n));
  navigator.vibrate?.(CUES[name].buzz);
}
