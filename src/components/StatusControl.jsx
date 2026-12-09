import { supabase } from '../lib/supabase';

const STATUSES = [
  { value: 'active', label: 'Aktiv' },
  { value: 'declined', label: 'Sa nej' },
  { value: 'lia_done', label: 'LIA klar' },
  { value: 'unreachable', label: 'Ej nåbart' },
];

const INTERESTS = [
  { value: '', label: 'Ej bedömd' },
  { value: 'high', label: 'Hög' },
  { value: 'medium', label: 'Medel' },
  { value: 'low', label: 'Låg' },
  { value: 'none', label: 'Inte alls' },
];

const CLEARED_FOLLOW_UP = { next_call_date: null, next_call_time: null, next_call_subject: null, next_call_contact_name: null };

// Milestone text for a status change, shown in the history and the school report.
function milestoneText(from, to, reason) {
  if (from === 'lia_done') return 'LIA klar borttagen';
  if (to === 'declined') return 'Sa nej';
  if (to === 'unreachable') return reason ? `Ej nåbart: ${reason}` : 'Ej nåbart';
  if (to === 'lia_done') return 'LIA klar';
  return 'Återaktiverad';
}

// Saves a status change with a milestone note. Returns an error message or null.
async function changeStatus(company, to, reason = '') {
  const update = { status: to, status_changed_at: new Date().toISOString() };
  if ((to === 'declined' || to === 'unreachable') && company.next_call_date && confirm('Ta bort återkomsten också?')) {
    Object.assign(update, CLEARED_FOLLOW_UP);
  }
  const { error } = await supabase.from('companies').update(update).eq('id', company.id);
  if (error) return error.message;
  await supabase.from('notes').insert({ company_id: company.id, kind: 'milestone', body: milestoneText(company.status, to, reason) });
  return null;
}

// Status buttons (Aktiv / Sa nej / LIA klar / Ej nåbart) and "Mitt intresse" for the company card.
export default function StatusControl({ company, onChanged }) {
  // Handles a click on a status button, with confirmations for LIA.
  async function handleStatus(to) {
    if (to === company.status) return;

    if (to === 'lia_done') {
      if (!confirm(`Har du fått LIA hos ${company.name}?`)) return;
      // Only one LIA at a time: the old one goes back to active.
      const { data: current } = await supabase.from('companies').select('id, name, status').eq('status', 'lia_done');
      const other = current?.find((c) => c.id !== company.id);
      if (other) {
        if (!confirm(`${other.name} är markerad som LIA klar. Ska ${company.name} ersätta den?`)) return;
        const err = await changeStatus(other, 'active');
        if (err) return alert(err);
      }
    }
    if (company.status === 'lia_done' && !confirm(`Ta bort LIA klar för ${company.name}?`)) return;

    // "Ej nåbart": optional short reason, e.g. "upphört" or "fel nummer, hittar inget annat".
    let reason = '';
    if (to === 'unreachable') {
      const answer = prompt('Orsak (valfritt), t.ex. "upphört", "finns inte" eller "fel nummer, hittar inget annat"');
      if (answer === null) return;
      reason = answer.trim();
    }

    const err = await changeStatus(company, to, reason);
    if (err) return alert(err);
    onChanged();
  }

  // Saves "Mitt intresse". Empty means not assessed.
  async function handleInterest(e) {
    const value = e.target.value || null;
    const { error } = await supabase.from('companies').update({ interest: value }).eq('id', company.id);
    if (error) return alert(error.message);
    onChanged();
  }

  return (
    <div className="status-control">
      <div role="group" aria-label="Status" className="status-buttons">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            aria-pressed={company.status === s.value}
            className={`status-button status-button-${s.value}`}
            onClick={() => handleStatus(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <label className="interest-select">
        Mitt intresse
        <select value={company.interest ?? ''} onChange={handleInterest}>
          {INTERESTS.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
        </select>
      </label>
    </div>
  );
}
