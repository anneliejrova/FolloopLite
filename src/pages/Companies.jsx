import { Link } from 'react-router';
import { useCompanies } from '../lib/useCompanies';
import { useStoredState } from '../lib/useStoredState';
import { companyGroup, filterByCity, filterByPhone, sortByInterest, sortByName, sortCompanies } from '../lib/companyInfo';
import { followUpState } from '../lib/followUp';
import { formatDay, shortUrl, toHref } from '../lib/formatters';
import Phone from '../components/Phone';
import NoteFlag from '../components/NoteFlag';
import InterestTag from '../components/InterestTag';
import CityFilter from '../components/CityFilter';
import PhoneFilter from '../components/PhoneFilter';
import InterestSort from '../components/InterestSort';
import StatusTag from '../components/StatusTag';

// All companies in alphabetical order, with the same phone and city filters as the queue.
export default function Companies() {
  const { companies, error } = useCompanies();
  const [phoneMode, setPhoneMode] = useStoredState('companies.phone', 'all');
  const [city, setCity] = useStoredState('companies.city', '');
  const [byInterest, setByInterest] = useStoredState('companies.byInterest', false);

  if (error) return <p className="error">Fel: {error}</p>;
  if (!companies) return <p className="muted">Laddar…</p>;

  const byPhone = filterByPhone(companies, phoneMode);
  const list = sortCompanies(sortByInterest(sortByName(filterByCity(byPhone, city)), byInterest));

  return (
    <section>
      <h1>Företag</h1>
      <div className="filters">
        <PhoneFilter value={phoneMode} onChange={setPhoneMode} />
        <CityFilter companies={byPhone} value={city} onChange={setCity} />
        <InterestSort value={byInterest} onChange={setByInterest} />
      </div>
      <p className="muted small">{list.length} företag</p>

      <ul className="list">
        {list.map((c) => (
          <li key={c.id} className={`row company-row${c.status === 'declined' ? ' row-done' : ''}${companyGroup(c) === 0 ? ' row-today' : ''}`}>
            <div>
              <Link to={`/foretag/${c.id}`} className="row-title">{c.name}</Link>
              <NoteFlag show={c.hasNotes} />
              <InterestTag interest={c.interest} />
              {c.city && <span className="muted"> · {c.city}</span>}
              <StatusTag status={c.status} />
              {c.about && <div className="row-about">{c.about}</div>}
              <div className="row-meta">
                {c.calledAt && <span>☎︎ Ringd {formatDay(new Date(c.calledAt))}</span>}
                {c.mailedAt && <span>✉︎ Mailad {formatDay(new Date(c.mailedAt))}</span>}
                {c.formAt && <span>✎︎ Formulär {formatDay(new Date(c.formAt))}</span>}
                {c.next_call_date && (
                  followUpState(c.next_call_date, c.next_call_time) === 'overdue'
                    ? <span className="overdue-text">⏰ Återkomst {formatDay(c.next_call_date)}</span>
                    : <span>Återkomst {formatDay(c.next_call_date)}</span>
                )}
              </div>
            </div>
            <div className="row-website">
              {c.website && <a href={toHref(c.website)} target="_blank" rel="noreferrer">{shortUrl(c.website)} ↗</a>}
            </div>
            <div className="row-phone"><Phone number={c.displayPhone} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
