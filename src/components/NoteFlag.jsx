// Small green flag shown after a company name when the company has notes.
export default function NoteFlag({ show }) {
  if (!show) return null;
  return <span className="note-flag" role="img" aria-label="Har anteckningar" title="Har anteckningar">⚑</span>;
}
