import { useEffect, useRef, useState } from 'react';
import { CHANNELS, toDateKey } from '../lib/formatters';
import DayBookings from './DayBookings';

const SUBJECTS = ['Ring tillbaka', 'Intervju', 'Möte'];

// Popup for a new note, with optional follow-up. Rendered only while open.
export default function NoteDialog({ company, contacts, defaultChannel = 'call', onSave, onClose }) {
  const dialogRef = useRef(null);
  const primary = contacts.find((c) => c.is_primary);
  const [channel, setChannel] = useState(defaultChannel);
  const [body, setBody] = useState('');
  const [contactId, setContactId] = useState(primary?.id ?? '');
  const [withFollowUp, setWithFollowUp] = useState(false);
  const [date, setDate] = useState('');
  const [allDay, setAllDay] = useState(true);
  const [time, setTime] = useState('');
  const [subject, setSubject] = useState('Ring tillbaka');
  const [followUpDone, setFollowUpDone] = useState(false);
  const [mailRequested, setMailRequested] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  // Opens as a modal: focus is trapped inside and Esc closes it.
  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (withFollowUp && !date) return setError('Välj ett datum för återkomsten.');
    if (withFollowUp && !allDay && !time) return setError('Välj en tid eller kryssa i Hela dagen.');
    if (!body.trim() && !withFollowUp && !mailRequested) return setError('Skriv något i anteckningen.');
    setSaving(true);
    const contact = contacts.find((c) => c.id === contactId);
    const err = await onSave({
      channel: channel || null,
      body: body.trim() || null,
      contact_id: contact?.id ?? null,
      contact_name: contact?.name ?? null,
      followUp: withFollowUp
        ? { date, time: allDay ? null : time, subject: subject.trim() || null, contactName: contact?.name ?? null }
        : null,
      followUpDone,
      mailRequested: channel !== 'email' && mailRequested,
    });
    setSaving(false);
    if (err) setError(err);
  }

  return (
    <dialog ref={dialogRef} className="dialog" onClose={onClose} aria-labelledby="note-title">
      <form onSubmit={handleSubmit}>
        <h2 id="note-title">Ny anteckning – {company.name}</h2>

        <fieldset className="inline">
          <legend>Kanal</legend>
          {CHANNELS.map((c) => (
            <label key={c.label}>
              <input type="radio" name="channel" value={c.value} checked={channel === c.value} onChange={() => setChannel(c.value)} />
              {' '}{c.icon} {c.label}
            </label>
          ))}
        </fieldset>

        <label>
          Anteckning
          <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} autoFocus />
        </label>

        <label>
          Kontaktperson
          <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
            <option value="">Ingen särskild</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>{c.name}{c.title ? `, ${c.title}` : ''}</option>
            ))}
          </select>
        </label>

        {channel !== 'email' && (
          <label className="check">
            <input type="checkbox" checked={mailRequested} onChange={(e) => setMailRequested(e.target.checked)} />
            {' '}✉︎ Mail efterfrågas
          </label>
        )}
        <label className="check">
          <input type="checkbox" checked={withFollowUp} onChange={(e) => setWithFollowUp(e.target.checked)} />
          {' '}Sätt återkomst
        </label>

        {withFollowUp && (
          <fieldset>
            <legend>Återkomst</legend>
            <label>Datum<input type="date" min={toDateKey(new Date())} value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <DayBookings date={date} companyId={company.id} />
            <label className="check">
              <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
              {' '}Hela dagen
            </label>
            {!allDay && <label>Tid<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>}
            <label>
              Ämne
              <input list="subjects" value={subject} onChange={(e) => setSubject(e.target.value)} />
              <datalist id="subjects">{SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
            </label>
          </fieldset>
        )}

        {!withFollowUp && company.next_call_date && (
          <label className="check">
            <input type="checkbox" checked={followUpDone} onChange={(e) => setFollowUpDone(e.target.checked)} />
            {' '}Återkomst klar
          </label>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        <div className="dialog-actions">
          <button type="submit" disabled={saving}>Spara</button>
          <button type="button" onClick={() => dialogRef.current.close()}>Avbryt</button>
        </div>
      </form>
    </dialog>
  );
}
