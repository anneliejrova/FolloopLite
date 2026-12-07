import { useState } from 'react';

const EMPTY = { name: '', title: '', direct_phone: '', email: '' };

// Small form for a new contact person. onAdd(contact) returns an error message or null.
export default function AddContactForm({ onAdd, onCancel }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);

  // Updates one field in the form.
  function set(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Namn måste fyllas i.');
      return;
    }
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null]));
    const err = await onAdd(clean);
    if (err) setError(err);
  }

  return (
    <form className="add-contact" onSubmit={handleSubmit}>
      <div className="fields">
        <label>Namn *<input value={form.name} onChange={set('name')} autoFocus /></label>
        <label>Titel<input value={form.title} onChange={set('title')} /></label>
        <label>Direktnr<input value={form.direct_phone} onChange={set('direct_phone')} /></label>
        <label>E-post<input type="email" value={form.email} onChange={set('email')} /></label>
      </div>
      {error && <p className="error">{error}</p>}
      <button type="submit">Spara kontakt</button>{' '}
      <button type="button" onClick={onCancel}>Avbryt</button>
    </form>
  );
}
