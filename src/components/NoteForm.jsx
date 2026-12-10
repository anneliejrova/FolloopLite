import { useState } from 'react';
import { CHANNELS, toDateKey } from '../lib/formatters';
import DayBookings from './DayBookings';

const SUBJECTS = ['Ring tillbaka', 'Intervju', 'Möte'];

// Note form placed directly on the company card, with optional follow-up.
// onSave(note) returns an error message, or null when saved. The parent resets the form via `key`.
export default function NoteForm({ company, contacts, onSave }) {
  const primary = contacts.find((c) => c.is_primary);

  // --- State ---
  const [channel, setChannel] = useState('call');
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

  // --- Event handlers ---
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

  // --- Render ---
  return (
    <form className="note-form" onSubmit={handleSubmit}>
      <label htmlFor="note-body" className="note-form-title">Ny anteckning</label>
      <textarea id="note-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} />

      <div className="note-form-row">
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
          Kontaktperson
          <select value={contactId} onChange={(e) => setContactId(e.target.value)}>
            <option value="">Ingen särskild</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>{c.name}{c.title ? `, ${c.title}` : ''}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="note-form-row">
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
        {!withFollowUp && company.next_call_date && (
          <label className="check">
            <input type="checkbox" checked={followUpDone} onChange={(e) => setFollowUpDone(e.target.checked)} />
            {' '}Nuvarande återkomst klar
          </label>
        )}
      </div>

      {withFollowUp && (
        <fieldset className="note-form-row">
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

      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? 'Sparar…' : 'Spara anteckning'}</button>
    </form>
  );
}
