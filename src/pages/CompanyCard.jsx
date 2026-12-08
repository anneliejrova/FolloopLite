import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { supabase } from '../lib/supabase';
import { formatPhone } from '../lib/formatPhone';
import { formatDay, formatTime, toHref } from '../lib/formatters';
import { followUpState } from '../lib/followUp';
import EditableField from '../components/EditableField';
import ContactCard from '../components/ContactCard';
import AddContactForm from '../components/AddContactForm';
import NoteForm from '../components/NoteForm';
import History from '../components/History';
import NoteFlag from '../components/NoteFlag';
import StatusTag from '../components/StatusTag';
import InterestTag from '../components/InterestTag';
import StatusControl from '../components/StatusControl';

// Turns a database error into a readable message.
function errorText(error) {
  if (error.code === '23505') return 'Det finns redan en likadan post (samma namn och uppgifter).';
  return error.message;
}

// One company: editable details, follow-up, contacts, quick attempts and history.
export default function CompanyCard() {
  const { id } = useParams();

  // --- State ---
  const [company, setCompany] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [addingContact, setAddingContact] = useState(false);
  const [noteFormKey, setNoteFormKey] = useState(0);

  // --- Data loading ---
  const load = useCallback(async () => {
    const [c, k, n] = await Promise.all([
      supabase.from('companies').select('*').eq('id', id).single(),
      supabase.from('contacts').select('*').eq('company_id', id).order('created_at'),
      supabase.from('notes').select('*').eq('company_id', id).order('created_at', { ascending: false }),
    ]);
    const error = c.error ?? k.error ?? n.error;
    if (error) {
      setLoadError(errorText(error));
      return;
    }
    setCompany(c.data);
    setContacts(k.data);
    setNotes(n.data);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // --- Company ---
  // Saves one company field. Returns an error message or null.
  async function saveCompany(field, value) {
    if (field === 'name' && !value) return 'Namn måste fyllas i.';
    const { error } = await supabase.from('companies').update({ [field]: value }).eq('id', id);
    if (error) return errorText(error);
    setCompany((prev) => ({ ...prev, [field]: value }));
    return null;
  }

  // Marks the current follow-up as done.
  async function clearFollowUp() {
    const cleared = { next_call_date: null, next_call_time: null, next_call_subject: null, next_call_contact_name: null };
    const { error } = await supabase.from('companies').update(cleared).eq('id', id);
    if (error) return alert(errorText(error));
    setCompany((prev) => ({ ...prev, ...cleared }));
  }

  // --- Contacts ---
  // Saves one contact field. Returns an error message or null.
  async function saveContact(contactId, field, value) {
    const { error } = await supabase.from('contacts').update({ [field]: value }).eq('id', contactId);
    if (error) return errorText(error);
    setContacts((prev) => prev.map((k) => (k.id === contactId ? { ...k, [field]: value } : k)));
    return null;
  }

  // Adds a contact. The first contact becomes the primary contact.
  async function addContact(contact) {
    const sameName = contacts.find((k) => k.name.toLowerCase() === contact.name.toLowerCase());
    if (sameName && !confirm(`${contact.name} finns redan, spara ändå?`)) return null;
    const { error } = await supabase
      .from('contacts')
      .insert({ ...contact, company_id: id, is_primary: contacts.length === 0 });
    if (error) return errorText(error);
    setAddingContact(false);
    await load();
    return null;
  }

  // Makes one contact primary. The old one is unset first (only one allowed).
  async function makePrimary(contactId) {
    await supabase.from('contacts').update({ is_primary: false }).eq('company_id', id).eq('is_primary', true);
    const { error } = await supabase.from('contacts').update({ is_primary: true }).eq('id', contactId);
    if (error) alert(errorText(error));
    await load();
  }

  // Deletes a contact after confirmation. Notes keep the name via contact_name.
  async function deleteContact(contact) {
    if (!confirm(`Ta bort ${contact.name}?`)) return;
    const { error } = await supabase.from('contacts').delete().eq('id', contact.id);
    if (error) return alert(errorText(error));
    await load();
  }

  // --- Notes ---
  // Saves a call attempt without contact. "Not there" asks for an optional short addition.
  async function saveAttempt(reason) {
    let body = reason;
    if (reason === 'Ej på plats') {
      const extra = prompt('Kort tillägg (valfritt), t.ex. "tillbaka efter jul?"');
      if (extra === null) return;
      if (extra.trim()) body = `Ej på plats: ${extra.trim()}`;
    }
    const { error } = await supabase.from('notes').insert({ company_id: id, kind: 'no_answer', channel: 'call', body });
    if (error) return alert(errorText(error));
    await load();
  }

  // Saves a note from the form and updates the company's follow-up.
  async function saveNote({ followUp, followUpDone, ...note }) {
    const { error } = await supabase.from('notes').insert({
      ...note,
      company_id: id,
      kind: 'note',
      follow_up_date: followUp?.date ?? null,
      follow_up_time: followUp?.time ?? null,
      follow_up_subject: followUp?.subject ?? null,
    });
    if (error) return errorText(error);

    let next = null;
    if (followUp) {
      next = {
        next_call_date: followUp.date,
        next_call_time: followUp.time,
        next_call_subject: followUp.subject,
        next_call_contact_name: followUp.contactName,
      };
    } else if (followUpDone) {
      next = { next_call_date: null, next_call_time: null, next_call_subject: null, next_call_contact_name: null };
    }
    if (next) {
      const res = await supabase.from('companies').update(next).eq('id', id);
      if (res.error) return errorText(res.error);
    }
    setNoteFormKey((k) => k + 1); // empties the form
    await load();
    return null;
  }

  // --- Render ---
  if (loadError) return <p className="error">Fel: {loadError}</p>;
  if (!company) return <p className="muted">Laddar…</p>;

  const primary = contacts.find((k) => k.is_primary);
  const hasNotes = notes.some((n) => n.kind === 'note');
  const state = company.next_call_date && followUpState(company.next_call_date, company.next_call_time);

  return (
    <section className="company-card">
      <h1>{company.name} <NoteFlag show={hasNotes} /><InterestTag interest={company.interest} /><StatusTag status={company.status} /></h1>

      <StatusControl company={company} onChanged={load} />

      <div className="big-phones">
        {company.phone && <div><span className="muted">Växel</span> <span className="phone">{formatPhone(company.phone)}</span></div>}
        {primary?.direct_phone && (
          <div><span className="muted">{primary.name}</span> <span className="phone">{formatPhone(primary.direct_phone)}</span></div>
        )}
      </div>

      <div className="card-actions">
        <button type="button" onClick={() => saveAttempt('Inget svar')}>Inget svar</button>
        <button type="button" onClick={() => saveAttempt('Ej på plats')}>Ej på plats</button>
      </div>

      <h2>Återkomst</h2>
      {company.next_call_date ? (
        <div className={`follow-up follow-up-${state}`}>
          {state === 'overdue' && '⏰ '}
          <strong>{formatDay(company.next_call_date)}</strong>
          {' '}{company.next_call_time ? formatTime(company.next_call_time) : 'Hela dagen'}
          {company.next_call_subject && ` – ${company.next_call_subject}`}
          {company.next_call_contact_name && ` (${company.next_call_contact_name})`}
          {state === 'overdue' && ' – försenad'}
          {' '}<button type="button" onClick={clearFollowUp}>✓ Klar</button>
        </div>
      ) : (
        <p className="muted">Ingen återkomst inbokad. Sätt en med en anteckning nedan.</p>
      )}

      <h2>Uppgifter</h2>
      <div className="fields">
        <EditableField label="Namn" value={company.name} onSave={(v) => saveCompany('name', v)} />
        <EditableField label="Ort" value={company.city} onSave={(v) => saveCompany('city', v)} />
        <EditableField label="Adress" value={company.address} onSave={(v) => saveCompany('address', v)} />
        <EditableField label="Telefon (växel)" value={company.phone} onSave={(v) => saveCompany('phone', v)} format={formatPhone} className="phone-field" />
        <EditableField label="E-post" type="email" value={company.email} onSave={(v) => saveCompany('email', v)} link={(v) => `mailto:${v}`} linkLabel="Mejla ↗" />
        <EditableField label="Webbsida" value={company.website} onSave={(v) => saveCompany('website', v)} link={toHref} />
        <EditableField label="Formulärlänk" value={company.form_url} onSave={(v) => saveCompany('form_url', v)} link={toHref} />
        <EditableField label="Om företaget" value={company.about} onSave={(v) => saveCompany('about', v)} className="wide" />
      </div>

      <h2>Kontaktpersoner</h2>
      {contacts.map((k) => (
        <ContactCard key={k.id} contact={k} onSave={saveContact} onMakePrimary={makePrimary} onDelete={deleteContact} />
      ))}
      {addingContact ? (
        <AddContactForm onAdd={addContact} onCancel={() => setAddingContact(false)} />
      ) : (
        <button type="button" onClick={() => setAddingContact(true)}>+ Kontaktperson</button>
      )}

      <h2>Anteckningar</h2>
      <NoteForm key={noteFormKey} company={company} contacts={contacts} onSave={saveNote} />

      <h2>Historik</h2>
      <History notes={notes} />
    </section>
  );
}
