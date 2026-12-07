import { citySuggestions } from '../lib/companyInfo';

// City field: typing filters the list right away and shows matching cities to click.
export default function CityFilter({ companies, value, onChange }) {
  const suggestions = value ? citySuggestions(companies, value) : [];
  const chosen = suggestions.length === 1 && suggestions[0].city.toLocaleLowerCase('sv') === value.trim().toLocaleLowerCase('sv');

  return (
    <div className="city-filter">
      <label htmlFor="city-filter">Stad</label>
      <div className="city-input">
        <input
          id="city-filter"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Skriv en stad…"
          autoComplete="off"
        />
        {value && (
          <button type="button" className="clear" onClick={() => onChange('')} aria-label="Rensa stad">×</button>
        )}
      </div>
      {value && !chosen && (
        <div className="suggestions" aria-live="polite">
          {suggestions.length === 0 && <span className="muted">Ingen stad börjar på "{value}"</span>}
          {suggestions.map((s) => (
            <button key={s.city} type="button" onClick={() => onChange(s.city)}>
              {s.city} <span className="muted">({s.count})</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
