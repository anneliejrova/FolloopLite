import { followUpState } from './followUp';
import { toDateKey } from './formatters';

// Adds derived facts to a company loaded with its contacts and notes.
export function describeCompany(c, now = new Date()) {
  const notes = [...(c.notes ?? [])].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); // newest first
  const contacts = c.contacts ?? [];
  const primary = contacts.find((k) => k.is_primary);
  const anyDirect = contacts.find((k) => k.direct_phone)?.direct_phone;
  const realNotes = notes.filter((n) => n.kind === 'note');
  // Notes that are an actual contact (call, mail, form). "Övrigt" (no channel) is just info and does not count.
  const contactNotes = realNotes.filter((n) => n.channel);
  const latestBy = (channel) => realNotes.find((n) => n.channel === channel)?.created_at ?? null;

  // "No answer" in a row since the latest real contact ("Övrigt" notes are skipped).
  let attemptsInRow = 0;
  for (const n of notes) {
    if (n.kind === 'note' && n.channel) break;
    if (n.kind === 'no_answer') attemptsInRow += 1;
  }
  const lastAttemptAt = notes.find((n) => n.kind === 'no_answer')?.created_at ?? null;
  const lastContact = contactNotes[0] ?? null; // newest real contact
  const lastNote = realNotes[0] ?? null;

  return {
    ...c,
    primary,
    hasNotes: realNotes.length > 0, // any note, incl. "Övrigt" (green flag)
    hasContact: contactNotes.length > 0, // called, mailed or form sent
    lastContactAt: lastContact?.created_at ?? null,
    lastContactChannel: lastContact ? lastContact.channel ?? '' : null,
    calledAt: latestBy('call'),
    mailedAt: latestBy('email'),
    formAt: latestBy('form'),
    hasPhone: Boolean(c.phone || anyDirect),
    // Primary contact's direct number first, then the switchboard.
    displayPhone: primary?.direct_phone || c.phone || anyDirect || null,
    attemptsInRow,
    lastNoteAt: lastNote?.created_at ?? null,
    lastNoteChannel: lastNote?.channel ?? null,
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

// Puts companies that said no last, and those that can't be reached after them, keeping the order within each group.
export function declinedLast(list) {
  const rank = (c) => (c.status === 'declined' ? 1 : c.status === 'unreachable' ? 2 : 0);
  return [...list].sort((a, b) => rank(a) - rank(b));
}

// My interest as sort weight; not assessed (null) counts as medium.
const INTEREST_WEIGHT = { high: 0, medium: 1, low: 2, none: 3 };
export const interestWeight = (c) => INTEREST_WEIGHT[c.interest] ?? 1;

// Stable sort on my interest (Hög, Medel/Ej bedömd, Låg, Inte alls); keeps the earlier order within each level.
export function sortByInterest(list, on = true) {
  if (!on) return list;
  return [...list].sort((a, b) => interestWeight(a) - interestWeight(b));
}

// List group in Företag: 0 = follow-up today or passed, 1 = rest, 2 = future follow-up, 3 = said no, 4 = can't be reached.
export function companyGroup(c, now = new Date()) {
  if (c.status === 'unreachable') return 4;
  if (c.status === 'declined') return 3;
  if (!c.next_call_date) return 1;
  return followUpState(c.next_call_date, c.next_call_time, now) === 'future' ? 2 : 0;
}

// Orders Företag: due follow-ups first (earliest first), then the rest, then future follow-ups (soonest first), said no, can't be reached last.
// Within the middle and "said no" groups the incoming order is kept (name, or interest + name).
export function sortCompanies(list, now = new Date()) {
  const when = (c) => `${c.next_call_date} ${c.next_call_time ?? '00:00'}`;
  return [...list].sort((a, b) => {
    const ga = companyGroup(a, now);
    const gb = companyGroup(b, now);
    if (ga !== gb) return ga - gb;
    if (ga === 0 || ga === 2) return when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0;
    return 0;
  });
}

// Said no, or can't be reached (ceased, doesn't exist, wrong details): dimmed, last in lists, never on Idag.
export const isClosed = (c) => c.status === 'declined' || c.status === 'unreachable';
