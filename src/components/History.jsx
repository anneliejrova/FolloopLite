import { channelIcon, channelLabel, formatDay, formatTime, toDateKey } from '../lib/formatters';

// Note history, newest first. Shows the clock time only when a day has several entries.
export default function History({ notes }) {
  if (notes.length === 0) return <p className="muted">Inga anteckningar än.</p>;

  const perDay = {};
  for (const n of notes) {
    const key = toDateKey(new Date(n.created_at));
    perDay[key] = (perDay[key] ?? 0) + 1;
  }

  return (
    <ul className="history">
      {notes.map((n) => {
        const at = new Date(n.created_at);
        const when = formatDay(at) + (perDay[toDateKey(at)] > 1 ? ` ${formatTime(at)}` : '');

        if (n.kind === 'no_answer') {
          return <li key={n.id} className="history-attempt">{when} – {n.body}</li>;
        }
        if (n.kind === 'milestone') {
          return <li key={n.id} className="history-milestone">{when} – {n.body}</li>;
        }
        return (
          <li key={n.id} className="history-note">
            <div className="history-heading">
              {when} – {n.contact_name ?? '–'} – <span className="channel-icon" aria-label={channelLabel(n.channel)}>{channelIcon(n.channel)}</span>
            </div>
            {n.body && <p>{n.body}</p>}
            {n.follow_up_date && (
              <p className="muted small">
                Återkom: {formatDay(n.follow_up_date)}
                {n.follow_up_time ? ` ${formatTime(n.follow_up_time)}` : ''}
                {n.follow_up_subject ? ` – ${n.follow_up_subject}` : ''}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
