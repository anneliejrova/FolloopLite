// Makes sure a stored web address can be opened, e.g. "emba.com" → "https://emba.com".
export function toHref(url) {
  if (!url) return "";
  const u = url.trim();
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

// Short, readable version of a web address, e.g. "https://www.emba.com/" → "emba.com".
export function shortUrl(url) {
  if (!url) return "";
  return url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

const WEEKDAYS = ["Sön", "Mån", "Tis", "Ons", "Tor", "Fre", "Lör"];
const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "maj",
  "jun",
  "jul",
  "aug",
  "sep",
  "okt",
  "nov",
  "dec",
];

// Parses "YYYY-MM-DD" as a local date (new Date("2026-12-15") would be UTC).
export function parseDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// Local date as "YYYY-MM-DD", e.g. for comparing days and for date inputs.
export function toDateKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Short day label, e.g. "Tis 24 nov". The year is added when it is not the current year.
export function formatDay(date) {
  const d = typeof date === "string" ? parseDate(date) : date;
  const year =
    d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : "";
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${year}`;
}

// Clock time as "10:42". Accepts a Date or a database time like "10:42:00".
export function formatTime(value) {
  if (typeof value === "string") return value.slice(0, 5);
  return value.toLocaleTimeString("sv-SE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Text symbols (not emoji), so they can be coloured with CSS
export const CHANNELS = [
  { value: 'call', label: 'Ringt', icon: '☎\uFE0E' },
  { value: 'email', label: 'Mailat', icon: '✉\uFE0E' },
  { value: 'form', label: 'Formulär', icon: '✎\uFE0E' },
  { value: '', label: 'Övrigt', icon: '✱' },
];

// Icon for a note's channel. null means "Övrigt".
export function channelIcon(channel) {
  return CHANNELS.find((c) => c.value === (channel ?? ""))?.icon ?? "";
}

// Label for a note's channel, e.g. "Ringt". null means "Övrigt".
export function channelLabel(channel) {
  return CHANNELS.find((c) => c.value === (channel ?? ''))?.label ?? '';
}
