import { Link } from 'react-router';
import { useCompanies } from '../lib/useCompanies';
import { useStoredState } from '../lib/useStoredState';
import { groupFollowUps, daysSince } from '../lib/followUp';
import { channelIcon, formatDay, formatTime } from '../lib/formatters';
import Phone from '../components/Phone';
import NoteFlag from '../components/NoteFlag';
import InterestTag from '../components/InterestTag';
import StatusTag from '../components/StatusTag';

// Name, tags and city: the left part of every row on this page.
function CompanyName({ c }) {
  return (
    <>
      <Link to={`/foretag/${c.id}`} className="row-title">{c.name}</Link>
      <NoteFlag show={c.hasNotes} />
      <InterestTag interest={c.interest} />
      <StatusTag status={c.status} />
      {c.city && <span className="muted"> · {c.city}</span>}
    </>
  );
}

// A row with a booked follow-up: when, subject, who, and the phone number large.
function FollowUpRow({ c, showDate = false, variant = '' }) {
  const when = `${showDate ? formatDay(c.next_call_date) + ' ' : ''}${c.next_call_time ? formatTime(c.next_call_time) : 'Hela dagen'}`;
  return (
    <li className={`row today-row ${variant}`}>
      <div>
        <CompanyName c={c} />
        <div className="row-meta">
          <span className={variant === 'row-overdue' ? 'overdue-text' : ''}>
            {variant === 'row-overdue' && '⏰ '}{when}
          </span>
          {c.next_call_subject && <span>{c.next_call_subject}</span>}
          {c.next_call_contact_name && <span>{c.next_call_contact_name}</span>}
        </div>
      </div>
      <div className="row-phone"><Phone number={c.displayPhone} /></div>
    </li>
  );
}

// A section with a heading and its rows; hidden when empty.
function Section({ title, items, showDate, variant }) {
  if (items.length === 0) return null;
  return (
    <>
      <h2>{title} ({items.length})</h2>
      <ul className="list">
        {items.map((c) => <FollowUpRow key={c.id} c={c} showDate={showDate} variant={variant} />)}
      </ul>
    </>
  );
}

// Start page: what to do today, what is coming, and ongoing contacts without a date.
export default function Today() {
  const { companies, error } = useCompanies();
  const [showUpcoming, setShowUpcoming] = useStoredState('today.upcoming', true);
  const [showLater, setShowLater] = useStoredState('today.later', false);
  const [showUndated, setShowUndated] = useStoredState('today.undated', true);

  if (error) return <p className="error">Fel: {error}</p>;
  if (!companies) return <p className="muted">Laddar…</p>;
  if (companies.length === 0) return <p>Inga företag än. Lägg in dem med SQL i Supabase.</p>;

  const g = groupFollowUps(companies);
  const nothingToday = g.overdue.length + g.todayTimed.length + g.todayAnytime.length === 0;
  const upcomingCount = g.days.reduce((sum, d) => sum + d.items.length, 0);

  return (
    <section className="today">
      <h1>Idag <span className="muted today-date">{formatDay(new Date())}</span></h1>

      <Section title="Försenade" items={g.overdue} showDate variant="row-overdue" />
      <Section title="Idag med klockslag" items={g.todayTimed} variant="row-today" />
      <Section title="Idag, när som helst" items={g.todayAnytime} variant="row-today" />
      {nothingToday && (
        <p className="muted">Inga samtal inbokade idag. <Link to="/ko">Gå till Kön</Link></p>
      )}

      <details open={showUpcoming} onToggle={(e) => setShowUpcoming(e.currentTarget.open)}>
        <summary><h2>Kommande 7 dagar ({upcomingCount})</h2></summary>
        {g.days.map((d) => (
          <div key={d.key} className={d.items.length ? 'day' : 'day day-empty'}>
            <h3>{formatDay(d.key)} ({d.items.length})</h3>
            {d.items.length > 0 && (
              <ul className="list">
                {d.items.map((c) => <FollowUpRow key={c.id} c={c} />)}
              </ul>
            )}
          </div>
        ))}
      </details>

      {g.later.length > 0 && (
        <details open={showLater} onToggle={(e) => setShowLater(e.currentTarget.open)}>
          <summary><h2>Längre fram ({g.later.length})</h2></summary>
          <ul className="list">
            {g.later.map((c) => <FollowUpRow key={c.id} c={c} showDate />)}
          </ul>
        </details>
      )}

      <details open={showUndated} onToggle={(e) => setShowUndated(e.currentTarget.open)}>
        <summary><h2>Utan datum ({g.undated.length})</h2></summary>
        {g.undated.length === 0 && <p className="muted">Alla pågående kontakter har en återkomst.</p>}
        <ul className="list">
          {g.undated.map((c) => {
            const days = daysSince(c.lastContactAt);
            return (
              <li key={c.id} className="row today-row">
                <div>
                  <CompanyName c={c} />
                  <div className="row-meta">
                    <span>
                      Senaste kontakt: {days === 0 ? 'idag' : days === 1 ? 'igår' : `${days} dagar sedan`}
                      {' · '}{channelIcon(c.lastContactChannel)}
                    </span>
                  </div>
                </div>
                <div className="row-phone"><Phone number={c.displayPhone} /></div>
              </li>
            );
          })}
        </ul>
      </details>
    </section>
  );
}
