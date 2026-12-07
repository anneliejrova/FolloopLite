import { supabase } from './supabase';

// Saves a call attempt without contact. Returns an error message or null.
export async function logAttempt(companyId, body) {
  const { error } = await supabase.from('notes').insert({ company_id: companyId, kind: 'no_answer', channel: 'call', body });
  return error ? error.message : null;
}

// Saves a quick note for mail or form, without text. Returns an error message or null.
export async function logWritten(companyId, channel) {
  const { error } = await supabase.from('notes').insert({ company_id: companyId, kind: 'note', channel });
  return error ? error.message : null;
}

// Saves a note and updates the company's follow-up. Returns an error message or null.
export async function saveNoteWithFollowUp(companyId, { followUp, followUpDone, ...note }) {
  const { error } = await supabase.from('notes').insert({
    ...note,
    company_id: companyId,
    kind: 'note',
    follow_up_date: followUp?.date ?? null,
    follow_up_time: followUp?.time ?? null,
    follow_up_subject: followUp?.subject ?? null,
  });
  if (error) return error.message;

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
    const res = await supabase.from('companies').update(next).eq('id', companyId);
    if (res.error) return res.error.message;
  }
  return null;
}

// Asks for an optional short addition for "Ej på plats". Returns the body, or null if cancelled.
export function askNotThereBody() {
  const extra = prompt('Kort tillägg (valfritt), t.ex. "tillbaka efter jul?"');
  if (extra === null) return null;
  return extra.trim() ? `Ej på plats: ${extra.trim()}` : 'Ej på plats';
}
