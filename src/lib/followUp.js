import { parseDate, toDateKey } from './formatters';

// Returns 'overdue', 'today' or 'future' for a follow-up date (and optional time).
export function followUpState(date, time, now = new Date()) {
  const today = toDateKey(now);
  if (date < today) return 'overdue';
  if (date > today) return 'future';
  if (time) {
    const [h, m] = time.split(':').map(Number);
    const at = parseDate(date);
    at.setHours(h, m);
    if (at < now) return 'overdue';
  }
  return 'today';
}
