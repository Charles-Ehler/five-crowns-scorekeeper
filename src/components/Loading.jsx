import { Component } from 'react';
import { useSlow } from '../hooks/useSlow.js';
import CardFan from './CardFan.jsx';

// Something went wrong or is missing. Always says it in plain words and
// offers a way on; raw database errors never reach the table.
export function Trouble({ title, message = 'Check the Wi-Fi, then try again.', children }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <CardFan />
      <h1 className="font-display text-4xl">{title}</h1>
      <p className="max-w-xs">{message}</p>
      {children ?? <button type="button" onClick={() => window.location.reload()} className="btn btn-solid">Try again</button>}
    </div>
  );
}

// If a page crashes, the header and tabs keep working and the page says so.
export class PageGuard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? <Trouble title="Misdeal" message="This page hit a problem. Saved scores are safe." /> : this.props.children;
  }
}

export default function Loading({ label = 'Shuffling the deck' }) {
  const slow = useSlow(true);
  if (slow) return <Trouble title="Still waiting" message="This is taking longer than usual. Nothing is lost. Check the Wi-Fi, or give it a moment." />;
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center" role="status">
      <span className="breathe"><CardFan /></span>
      <p className="font-display text-3xl">{label}</p>
    </div>
  );
}
