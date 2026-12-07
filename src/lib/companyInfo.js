import { toDateKey } from './formatters';

// Adds derived facts to a company loaded with its contacts and notes.
export function describeCompany(c, now = new Date()) {
  const notes = [...(c.notes ?? [])].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); // newest first
  const contacts = c.contacts ?? [];
  const primary = contacts.find((k) => k.is_primary);
  const anyDirect = contacts.find((k) => k.direct_phone)?.direct_phone;
  const realNotes = notes.filter((n) => n.kind === 'note');
  const latestBy = (channel) => realNotes.find((n) => n.channel === channel)?.created_at ?? null;

  // "No answer" in a row since the latest real note.
  let attemptsInRow = 0;
  for (const n of notes) {
    if (n.kind === 'note') break;
    if (n.kind === 'no_answer') attemptsInRow += 1;
  }
  const lastAttemptAt = notes.find((n) => n.kind === 'no_answer')?.created_at ?? null;

  return {
    ...c,
    primary,
    hasNotes: realNotes.length > 0,
    calledAt: latestBy('call'),
    mailedAt: latestBy('email'),
    formAt: latestBy('form'),
    hasPhone: Boolean(c.phone || anyDirect),
    // Primary contact's direct number first, then the switchboard.
    displayPhone: primary?.direct_phone || c.phone || anyDirect || null,
    attemptsInRow,
    lastAttemptAt,
    triedToday: lastAttemptAt ? toDateKey(new Date(lastAttemptAt)) === toDateKey(now) : false,
  };
}

// Latest mail or form contact, or null.
export function writtenContactAt(c) {
  const dates = [c.mailedAt, c.formAt].filter(Boolean).sort();
  return dates.at(-1) ?? null;
}

// The queue: active, never reached by phone and no follow-up booked (those are on Idag).
export function isInQueue(c) {
  return c.status === 'active' && !c.calledAt && !c.next_call_date;
}

// 0 = not contacted yet, 1 = tried before today, 2 = done for now (tried today, or mailed/form sent).
export function queueRank(c) {
  if (c.triedToday || writtenContactAt(c)) return 2;
  return c.lastAttemptAt ? 1 : 0;
}

// Sorts the queue: not contacted first (oldest added first), then oldest attempt, done-for-now last.
export function sortQueue(list) {
  const lastTouch = (c) => [c.lastAttemptAt, writtenContactAt(c)].filter(Boolean).sort().at(-1);
  return [...list].sort((a, b) => {
    const ra = queueRank(a);
    const rb = queueRank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 0) return a.created_at < b.created_at ? -1 : 1;
    return lastTouch(a) < lastTouch(b) ? -1 : 1;
  });
}

// Keeps companies with phone ('with'), without phone ('without') or all ('all').
export function filterByPhone(list, mode) {
  if (mode === 'with') return list.filter((c) => c.hasPhone);
  if (mode === 'without') return list.filter((c) => !c.hasPhone);
  return list;
}

// Alphabetical by name, Swedish order (å, ä, ö last).
export function sortByName(list) {
  return [...list].sort((a, b) => a.name.localeCompare(b.name, 'sv'));
}

// --- City filter ---
const norm = (s) => (s ?? '').trim().toLocaleLowerCase('sv');

// Cities starting with the query, with number of companies, e.g. [{ city: 'Sala', count: 2 }].
export function citySuggestions(list, query) {
  const q = norm(query);
  const counts = new Map();
  for (const c of list) {
    if (c.city && norm(c.city).startsWith(q)) counts.set(c.city, (counts.get(c.city) ?? 0) + 1);
  }
  return [...counts].map(([city, count]) => ({ city, count })).sort((a, b) => a.city.localeCompare(b.city, 'sv'));
}

// Keeps companies whose city starts with the query; an exact city name only keeps that city.
export function filterByCity(list, query) {
  const q = norm(query);
  if (!q) return list;
  const exact = list.some((c) => norm(c.city) === q);
  return list.filter((c) => (exact ? norm(c.city) === q : norm(c.city).startsWith(q)));
}

// Puts companies that said no last, keeping the order within each group.
export function declinedLast(list) {
  return [...list].sort((a, b) => (a.status === 'declined') - (b.status === 'declined'));
}