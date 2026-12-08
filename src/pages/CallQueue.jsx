import { useState } from 'react';
import { Link } from 'react-router';
import { useCompanies } from '../lib/useCompanies';
import { useStoredState } from '../lib/useStoredState';
import { filterByCity, filterByPhone, interestWeight, isInQueue, queueRank, sortQueue } from '../lib/companyInfo';
import { askNotThereBody, logAttempt, logWritten, saveNoteWithFollowUp } from '../lib/notes';
import { formatDay, formatTime, shortUrl, toHref } from '../lib/formatters';
import Phone from '../components/Phone';
import NoteFlag from '../components/NoteFlag';
import InterestTag from '../components/InterestTag';
import CityFilter from '../components/CityFilter';
import PhoneFilter from '../components/PhoneFilter';
import InterestSort from '../components/InterestSort';
import NoteDialog from '../components/NoteDialog';

// The queue: companies not reached by phone and without a booked follow-up.
// Filter on phone and/or city. Contacted-for-now companies sink to the bottom.
export default function CallQueue() {
  const { companies, error, reload } = useCompanies();
  const [phoneMode, setPhoneMode] = useStoredState('queue.phone', 'all');
  const [city, setCity] = useStoredState('queue.city', '');
  const [byInterest, setByInterest] = useStoredState('queue.byInterest', false);
  const [noteFor, setNoteFor] = useState(null);

  // --- Event handlers ---
  // Saves "Inget svar" or "Ej på plats"; the company moves down the queue.
  async function handleAttempt(company, reason) {
    const body = reason === 'Ej på plats' ? askNotThereBody() : reason;
    if (body === null) return;
    const err = await logAttempt(company.id, body);
    if (err) alert(err);
    await reload();
  }

  // Logs a mail or form contact with one click.
  async function handleWritten(company, channel) {
    const err = await logWritten(company.id, channel);
    if (err) alert(err);
    await reload();
  }

  // Saves a note from the dialog. A call note takes the company out of the queue.
  async function handleNote(note) {
    const err = await saveNoteWithFollowUp(noteFor.id, note);
    if (err) return err;
    setNoteFor(null);
    await reload();
    return null;
  }

  // --- Render ---
  if (error) return <p className="error">Fel: {error}</p>;
  if (!companies) return <p className="muted">Laddar…</p>;

  const queue = companies.filter(isInQueue);
  const byPhone = filterByPhone(queue, phoneMode);
  const sorted = sortQueue(filterByCity(byPhone, city));
  // With interest sort on: done-for-now stays last, interest decides the order within the rest.
  const list = byInterest
    ? [...sorted].sort((a, b) => (queueRank(a) === 2) - (queueRank(b) === 2) || interestWeight(a) - interestWeight(b))
    : sorted;
  const left = list.filter((c) => queueRank(c) < 2).length;

  return (
    <section>
      <h1>Kön</h1>
      <div className="filters">
        <PhoneFilter value={phoneMode} onChange={setPhoneMode} />
        <CityFilter companies={byPhone} value={city} onChange={setCity} />
        <InterestSort value={byInterest} onChange={setByInterest} />
      </div>
      <p className="muted small">{left} kvar att kontakta · {list.length} i urvalet</p>

      {list.length === 0 && <p className="muted">Inga företag i det här urvalet.</p>}
      <ul className="list">
        {list.map((c) => (
          <li key={c.id} className={`row queue-row${queueRank(c) === 2 ? ' row-done' : ''}`}>
            <div>
              <Link to={`/foretag/${c.id}`} className="row-title">{c.name}</Link>
              <NoteFlag show={c.hasNotes} />
              <InterestTag interest={c.interest} />
              {c.city && <span className="muted"> · {c.city}</span>}
              {c.about && <div className="row-about">{c.about}</div>}
              <div className="row-meta">
                {c.attemptsInRow > 0 && <span>{c.attemptsInRow} försök</span>}
                {c.triedToday && <span>Försökt idag {formatTime(new Date(c.lastAttemptAt))}</span>}
                {c.mailedAt && <span>✉︎ Mailat {formatDay(new Date(c.mailedAt))}</span>}
                {c.formAt && <span>✎︎ Formulär {formatDay(new Date(c.formAt))}</span>}
                {c.primary?.direct_phone && <span>{c.primary.name}</span>}
              </div>
            </div>
            <div className="row-website">
              {c.website && <a href={toHref(c.website)} target="_blank" rel="noreferrer">{shortUrl(c.website)} ↗</a>}
            </div>
            <div className="row-phone"><Phone number={c.displayPhone} /></div>
            <div className="row-actions">
              {c.hasPhone && (
                <>
                  <button type="button" onClick={() => handleAttempt(c, 'Inget svar')}>Inget svar</button>
                  <button type="button" onClick={() => handleAttempt(c, 'Ej på plats')}>Ej på plats</button>
                </>
              )}
              <button type="button" onClick={() => handleWritten(c, 'email')} aria-label={`Logga mejl till ${c.name}`}>✉︎ Mailat</button>
              <button type="button" onClick={() => handleWritten(c, 'form')} aria-label={`Logga formulär till ${c.name}`}>✎︎ Formulär</button>
              <button type="button" onClick={() => setNoteFor(c)}>Anteckning</button>
            </div>
          </li>
        ))}
      </ul>

      {noteFor && (
        <NoteDialog company={noteFor} contacts={noteFor.contacts} onSave={handleNote} onClose={() => setNoteFor(null)} />
      )}
    </section>
  );
}
