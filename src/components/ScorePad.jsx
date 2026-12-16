import { useEffect, useRef, useState } from 'react';
import { Delete, Grid3x3, Spade } from 'lucide-react';
import { cardsDealtForRound, cardValue, isPossibleScore, JOKER_VALUE, RANK_INDEX } from '../lib/fiveCrowns.js';
import { colorVar, onColorVar } from '../lib/suits.js';
import Pip from './Pip.jsx';

// A pad key. After a tap it lets go of focus: otherwise Enter on a real
// keyboard would press the same key again instead of moving on.
function Key({ onPress, className = '', ...props }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        if (e.detail > 0) e.currentTarget.blur();
        onPress();
      }}
      className={`key ${className}`}
      {...props}
    />
  );
}

// The app's own keypad: asks who went out, then walks around the table. The
// phone's keyboard never opens. The big key always does the next thing.
export default function ScorePad({ hand, players, colors, round, saveLabel = 'Save', saving, error, onSave, keyboard = true, inSheet = false }) {
  const [counting, setCounting] = useState(false);
  const [cards, setCards] = useState({ id: null, list: [] });
  const { step, ready } = hand;
  const active = players.find((p) => p.id === step);
  const entry = active && hand.entryOf(active.id);
  // The counted cards only stand while they still add up to the score shown.
  // Otherwise (a new hand, or a typed-over score) counting starts fresh.
  const counted = String(cards.list.reduce((sum, c) => sum + c.value, 0));
  const list = cards.id === step && entry?.score === counted ? cards.list : [];

  function count(next) {
    setCards({ id: step, list: next });
    hand.put(step, next.length ? String(next.reduce((sum, c) => sum + c.value, 0)) : '');
  }

  const canGoOn = active ? entry.wentOut || entry.score !== '' : ready;
  function advance() {
    if (saving || !canGoOn) return;
    if (ready) onSave();
    else hand.next();
  }

  // Digits, Backspace, O for out, Enter for next.
  const onKey = useRef(null);
  useEffect(() => {
    onKey.current = (e) => {
      if (!keyboard || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input')) return;
      if (Boolean(document.querySelector('dialog[open]')) !== inSheet) return;
      if (active && /^\d$/.test(e.key)) hand.digit(active.id, e.key);
      else if (active && e.key === 'Backspace') hand.backspace(active.id);
      else if (active && e.key.toLowerCase() === 'o') hand.goOut(active.id);
      else if (e.key === 'Enter' && !e.target.closest?.('button, a')) advance();
      else return;
      e.preventDefault();
    };
  });
  useEffect(() => {
    const handler = (e) => onKey.current(e);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const problem = error && (
    <p role="alert" className="mb-3 rounded-xl bg-heart px-3 py-2 text-sm font-semibold text-white">
      {error}. Your scores are still here.
    </p>
  );
  const bigKey = (className) => (
    <Key onPress={advance} disabled={saving || !canGoOn} className={`!bg-fg text-lg !text-canvas ${className}`}>
      {saving ? 'Saving…' : ready ? saveLabel : 'Next'}
    </Key>
  );

  if (step === 'out') {
    return (
      <div>
        {problem}
        <h2 className="mb-3 font-display text-2xl leading-none">Who went out?</h2>
        <div className="grid grid-cols-2 gap-2">
          {players.map((p) => (
            <Key key={p.id} onPress={() => hand.goOut(p.id)} className="min-h-16 md:min-h-20 !justify-start gap-2.5 px-3 py-2 text-left text-xl" style={{ background: colorVar(colors[p.id]), color: onColorVar(colors[p.id]) }}>
              <Pip suit={colors[p.id]} className="h-6 w-6" />
              <span className="min-w-0 truncate">{p.name}</span>
            </Key>
          ))}
        </div>
      </div>
    );
  }

  if (!active) {
    return (
      <div>
        {problem}
        <h2 className="font-display text-2xl leading-none">{inSheet ? 'Tap a name to fix it' : 'Everyone’s in'}</h2>
        {!inSheet && <p className="mt-1 text-soft">Tap a player to change their score.</p>}
        {bigKey('mt-4 w-full key-h')}
      </div>
    );
  }

  const doubtful = entry.score !== '' && !entry.wentOut && !isPossibleScore(Number(entry.score), round);
  let note = 'Points left in their hand';
  if (doubtful) note = `${cardsDealtForRound(round)} cards can’t make ${entry.score}. Typo?`;
  else if (entry.wentOut) note = 'Went out, so 0 points';
  else if (counting) note = list.map((c) => c.label).join(' + ') || 'Tap each card in their hand';

  const digit = (d) => <Key onPress={() => hand.digit(active.id, d)} className="key-h text-2xl">{d}</Key>;

  return (
    <div role="group" aria-label={`Score for ${active.name}`}>
      {problem}
      {/* Whose score this is, in their color: hard to type into the wrong person. */}
      <div className="mb-2 flex items-center gap-3 rounded-[0.8rem] px-3 py-2" style={{ background: colorVar(colors[active.id]), color: onColorVar(colors[active.id]) }}>
        <Pip suit={colors[active.id]} className="h-7 w-7" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-2xl font-extrabold leading-tight">{active.name}</p>
          <p className={`break-words text-sm font-semibold ${doubtful ? 'rounded bg-stock px-1.5 text-ink' : ''}`}>{note}</p>
        </div>
        <output className="text-5xl font-extrabold leading-none tabular-nums">
          {entry.wentOut ? 'Out' : entry.score || <span className="opacity-40">0</span>}
        </output>
      </div>

      {counting ? (
        <div className="grid grid-cols-4 gap-1.5">
          {RANK_INDEX.map((rank, i) => {
            const value = cardValue(i, round);
            const wild = i === round - 1;
            return (
              <Key key={rank} aria-label={`${rank}${wild ? ', wild' : ''}, ${value} points`} onPress={() => count([...list, { label: rank, value }])} className={`key-h flex-col gap-0.5 leading-none ${wild ? '!bg-gold !text-ink' : ''}`}>
                <span className="text-xl">{rank}</span>
                {(wild || i > 7) && <span className="text-xs font-semibold">{wild ? 'wild 20' : value}</span>}
              </Key>
            );
          })}
          <Key aria-label="Joker, 50 points" onPress={() => count([...list, { label: 'Joker', value: JOKER_VALUE }])} className="key-h flex-col gap-0.5 !bg-violet leading-none !text-white">
            Joker
            <span className="text-xs font-semibold">50</span>
          </Key>
          <Key onPress={() => setCounting(false)} aria-label="Back to the number pad" className="key-h"><Grid3x3 size={22} /></Key>
          <Key onPress={() => count(list.slice(0, -1))} disabled={!list.length} aria-label="Take back the last card" className="key-h"><Delete size={22} /></Key>
          {bigKey('col-span-2')}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-1.5">
          {digit('1')}{digit('2')}{digit('3')}
          <Key onPress={() => hand.backspace(active.id)} aria-label="Delete the last digit" className="key-h"><Delete size={22} /></Key>
          {digit('4')}{digit('5')}{digit('6')}
          {bigKey('row-span-3 h-full')}
          {digit('7')}{digit('8')}{digit('9')}
          <Key onPress={() => hand.goOut(active.id)} aria-pressed={entry.wentOut} className={`key-h text-sm leading-tight ${entry.wentOut ? '!bg-club !text-white' : ''}`}>Went out</Key>
          {digit('0')}
          <Key onPress={() => setCounting(true)} className="key-h flex-col gap-0.5 text-xs leading-none"><Spade size={18} fill="currentColor" />Add cards</Key>
        </div>
      )}
    </div>
  );
}
