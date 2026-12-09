import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { formatDay, formatTime } from '../lib/formatters';

// Shows what is already booked on a chosen day, so you can leave room around e.g. an interview.
export default function DayBookings({ date, companyId }) {
  const [result, setResult] = useState({ date: null, items: [] });

  useEffect(() => {
    if (!date) return;
    supabase
      .from('companies')
      .select('id, name, next_call_time, next_call_subject, next_call_contact_name')
      .eq('next_call_date', date)
      .not('status', 'in', '(declined,unreachable)')
      .order('next_call_time', { ascending: true, nullsFirst: true })
      .then(({ data }) => setResult({ date, items: (data ?? []).filter((c) => c.id !== companyId) }));
  }, [date, companyId]);

  if (!date || result.date !== date) return null;
  if (result.items.length === 0) return <p className="day-bookings muted small">Inget annat bokat {formatDay(date)}.</p>;

  return (
    <div className="day-bookings" aria-live="polite">
      <p className="small"><strong>Redan bokat {formatDay(date)}:</strong></p>
      <ul>
        {result.items.map((c) => (
          <li key={c.id} className="small">
            {c.next_call_time ? formatTime(c.next_call_time) : 'Hela dagen'} {c.name}
            {c.next_call_subject && ` – ${c.next_call_subject}`}
            {c.next_call_contact_name && ` (${c.next_call_contact_name})`}
          </li>
        ))}
      </ul>
    </div>
  );
}
