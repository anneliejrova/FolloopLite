// Three-digit area codes (incl. 010 and mobile 07X). Everything else after 0 is treated as four digits, except 08.
const AREA3 = new Set(['010','011','013','016','018','019','021','023','026','031','033','035','036','040','042','044','046','054','060','063','070','072','073','076','079','090']);

// Groups the subscriber part: 5 → 123 45, 6 → 12 34 56, 7 → 123 45 67, 8 → 123 456 78.
function groupLocal(d) {
  if (d.length === 5) return `${d.slice(0,3)} ${d.slice(3)}`;
  if (d.length === 6) return `${d.slice(0,2)} ${d.slice(2,4)} ${d.slice(4)}`;
  if (d.length === 7) return `${d.slice(0,3)} ${d.slice(3,5)} ${d.slice(5)}`;
  if (d.length === 8) return `${d.slice(0,3)} ${d.slice(3,6)} ${d.slice(6)}`;
  return null;
}

// Formats a Swedish phone number for reading, e.g. 070-123 45 67. Unknown formats are returned as typed.
export function formatPhone(raw) {
  if (!raw) return '';
  let d = raw.replace(/[^\d+]/g, '');
  if (d.startsWith('+46')) d = '0' + d.slice(3);
  else if (d.startsWith('0046')) d = '0' + d.slice(4);
  d = d.replace(/^00?(?=0)/, '0').replace(/\D/g, '');
  if (!d.startsWith('0')) return raw.trim();
  const area = d.startsWith('08') ? 2 : AREA3.has(d.slice(0,3)) ? 3 : 4;
  const local = groupLocal(d.slice(area));
  return local ? `${d.slice(0, area)}-${local}` : raw.trim();
}