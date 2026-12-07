// Dropdown: all companies, only with phone number, or only without.
export default function PhoneFilter({ value, onChange }) {
  return (
    <label>
      Telefon
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="all">Alla</option>
        <option value="with">Med telefonnr</option>
        <option value="without">Utan telefonnr</option>
      </select>
    </label>
  );
}
