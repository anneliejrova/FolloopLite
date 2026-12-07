import { useId, useRef, useState } from 'react';

// A field that is always editable. Saves on blur or Enter, Esc cancels.
// onSave(value) returns an error message, or null when it went well.
export default function EditableField({ label, value, onSave, format, link, linkLabel = 'Öppna ↗', type = 'text', className = '' }) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [message, setMessage] = useState(null);
  const cancelRef = useRef(false);

  // Shows the formatted value (e.g. a grouped phone number) when not editing.
  const shown = focused ? draft : format && value ? format(value) : value ?? '';

  // --- Event handlers ---
  function handleFocus() {
    setDraft(value ?? '');
    setFocused(true);
  }

  async function handleBlur() {
    setFocused(false);
    if (cancelRef.current) {
      cancelRef.current = false;
      return;
    }
    const next = draft.trim();
    if (next === (value ?? '')) return;
    const error = await onSave(next === '' ? null : next);
    setMessage(error ? { text: error, isError: true } : { text: 'Sparat ✓', isError: false });
    setTimeout(() => setMessage(null), error ? 4000 : 1500);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') e.currentTarget.blur();
    if (e.key === 'Escape') {
      cancelRef.current = true;
      e.currentTarget.blur();
    }
  }

  // --- Render ---
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-input">
        <input
          id={id}
          type={type}
          value={shown}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          aria-describedby={message ? `${id}-msg` : undefined}
        />
        {link && value && (
          <a href={link(value)} target="_blank" rel="noreferrer" className="field-link">{linkLabel}</a>
        )}
      </div>
      {message && (
        <span id={`${id}-msg`} className={message.isError ? 'field-msg error' : 'field-msg'}>{message.text}</span>
      )}
    </div>
  );
}
