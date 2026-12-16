import CardFan from './CardFan.jsx';

export default function EmptyState({ title, message, children }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <CardFan />
      <h1 className="font-display text-4xl">{title}</h1>
      {message && <p className="max-w-xs text-soft">{message}</p>}
      {children}
    </div>
  );
}
