const DAY_MS = 24 * 60 * 60 * 1000;
const midnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

// Counts calendar days, not 24-hour blocks: last night's game was yesterday
// even at breakfast. Rounded because a clock-change day isn't 24 hours.
export function formatRelativeDate(timestamp, now = new Date()) {
  if (!timestamp?.toDate) return '';
  const days = Math.round((midnight(now) - midnight(timestamp.toDate())) / DAY_MS);
  const ago = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;

  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return ago(days, 'day');
  if (days < 30) return ago(Math.floor(days / 7), 'week');
  if (days < 365) return ago(Math.floor(days / 30), 'month');
  return ago(Math.floor(days / 365), 'year');
}
