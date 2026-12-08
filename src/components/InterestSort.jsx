// Checkbox: sort the list on my interest first (not assessed counts as Medel).
export default function InterestSort({ value, onChange }) {
  return (
    <label className="interest-sort" title="Ej bedömda räknas som Medel">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      Sortera på mitt intresse
    </label>
  );
}
