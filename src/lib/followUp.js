import { parseDate, toDateKey } from './formatters';

export const UPCOMING_DAYS = 7;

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

// Whole days between an ISO timestamp and now, e.g. 12 for "12 dagar sedan".
export function daysSince(iso, now = new Date()) {
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((start(now) - start(new Date(iso))) / 86400000);
}

// Sort key for date + time; "whole day" (no time) comes first within a day.
const whenKey = (c) => `${c.next_call_date} ${c.next_call_time ?? '00:00'}`;
const byWhen = (a, b) => (whenKey(a) < whenKey(b) ? -1 : whenKey(a) > whenKey(b) ? 1 : a.name.localeCompare(b.name, 'sv'));

// Groups companies for the Today page. Companies that said no are never shown.
export function groupFollowUps(companies, now = new Date()) {
  const booked = companies.filter((c) => c.next_call_date && c.status !== 'declined' && c.status !== 'unreachable');
  const today = toDateKey(now);
  const state = (c) => followUpState(c.next_call_date, c.next_call_time, now);

  const overdue = booked.filter((c) => state(c) === 'overdue').sort(byWhen);
  const todayList = booked.filter((c) => c.next_call_date === today && state(c) === 'today');
  const todayTimed = todayList.filter((c) => c.next_call_time).sort(byWhen);
  const todayAnytime = todayList.filter((c) => !c.next_call_time).sort(byWhen);

  // The next 7 days, including empty days so the gaps are visible.
  const days = [];
  for (let i = 1; i <= UPCOMING_DAYS; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const key = toDateKey(d);
    days.push({ key, items: booked.filter((c) => c.next_call_date === key).sort(byWhen) });
  }
  const lastKey = days.at(-1).key;
  const later = booked.filter((c) => c.next_call_date > lastKey).sort(byWhen);

  // Ongoing without a date: active, has a real note, no follow-up. Longest since contact first.
  const undated = companies
    .filter((c) => c.status === 'active' && c.hasContact && !c.next_call_date)
    .sort((a, b) => (a.lastContactAt < b.lastContactAt ? -1 : 1));

  return { overdue, todayTimed, todayAnytime, days, later, undated };
}
