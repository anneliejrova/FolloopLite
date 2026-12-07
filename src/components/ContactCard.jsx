import EditableField from './EditableField';
import { formatPhone } from '../lib/formatPhone';

// One contact person: all fields editable, primary contact choice and delete.
export default function ContactCard({ contact, onSave, onMakePrimary, onDelete }) {
  // Saves one field; the name can never be empty.
  function save(field) {
    return (value) => {
      if (field === 'name' && !value) return Promise.resolve('Namn måste fyllas i.');
      return onSave(contact.id, field, value);
    };
  }

  return (
    <div className="contact">
      <div className="fields">
        <EditableField label="Namn" value={contact.name} onSave={save('name')} />
        <EditableField label="Titel" value={contact.title} onSave={save('title')} />
        <EditableField label="Direktnr" value={contact.direct_phone} onSave={save('direct_phone')} format={formatPhone} className="phone-field" />
        <EditableField label="E-post" type="email" value={contact.email} onSave={save('email')} link={(v) => `mailto:${v}`} linkLabel="Mejla ↗" />
      </div>
      <div className="contact-actions">
        <label>
          <input type="radio" name="primary" checked={contact.is_primary} onChange={() => onMakePrimary(contact.id)} />
          {' '}Huvudkontakt
        </label>
        <button type="button" className="link-button danger" onClick={() => onDelete(contact)}>
          Ta bort {contact.name}
        </button>
      </div>
    </div>
  );
}
