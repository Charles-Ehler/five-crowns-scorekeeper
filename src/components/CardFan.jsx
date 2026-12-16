import PlayingCard from './PlayingCard.jsx';

// A little hand of cards for empty, loading and error screens.
export default function CardFan() {
  return (
    <span className="flex h-28 items-end" aria-hidden="true">
      {[2, 1, 3].map((round, i) => (
        <span key={round} className="-mx-5 origin-bottom" style={{ transform: `rotate(${(i - 1) * 16}deg) translateY(${i === 1 ? -8 : 0}px)` }}>
          <PlayingCard round={round} className="text-[8px]" />
        </span>
      ))}
    </span>
  );
}
