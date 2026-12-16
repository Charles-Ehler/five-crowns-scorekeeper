// The date as a tiny card: day of the month where the rank goes.
export default function DateCard({ ts }) {
  const d = ts?.toDate?.();
  const part = (options) => d?.toLocaleDateString(undefined, options) ?? '';
  return (
    <span className="stock flex h-[3.9rem] w-[2.9rem] shrink-0 flex-col items-center justify-center rounded-md leading-none">
      <span className="text-[0.7rem] font-bold text-heart">{part({ month: 'short' })}</span>
      <span className="my-0.5 text-2xl font-extrabold tabular-nums">{d ? d.getDate() : '?'}</span>
      <span className="text-[0.7rem] font-semibold text-[#625871]">{part({ weekday: 'short' })}</span>
    </span>
  );
}
