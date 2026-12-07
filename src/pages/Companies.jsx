import { Link } from 'react-router';
import { useCompanies } from '../lib/useCompanies';
import { useStoredState } from '../lib/useStoredState';
import { declinedLast, filterByCity, filterByPhone, sortByName } from '../lib/companyInfo';
import { formatDay, shortUrl, toHref } from '../lib/formatters';
import Phone from '../components/Phone';
import NoteFlag from '../components/NoteFlag';
import CityFilter from '../components/CityFilter';
import PhoneFilter from '../components/PhoneFilter';
import StatusTag from '../components/StatusTag';

// All companies in alphabetical order, with the same phone and city filters as the queue.
export default function Companies() {
  const { companies, error } = useCompanies();
  const [phoneMode, setPhoneMode] = useStoredState('companies.phone', 'all');
  const [city, setCity] = useStoredState('companies.city', '');

  if (error) return <p className="error">Fel: {error}</p>;
  if (!companies) return <p className="muted">Laddar…</p>;

  const byPhone = filterByPhone(companies, phoneMode);
  const list = declinedLast(sortByName(filterByCity(byPhone, city)));

  return (
    <section>
      <h1>Företag</h1>
      <div className="filters">
        <PhoneFilter value={phoneMode} onChange={setPhoneMode} />
        <CityFilter companies={byPhone} value={city} onChange={setCity} />
      </div>
      <p className="muted small">{list.length} företag</p>

      <ul className="list">
        {list.map((c) => (
          <li key={c.id} className={`row company-row${c.status === 'declined' ? ' row-done' : ''}`}>
            <div>
              <Link to={`/foretag/${c.id}`} className="row-title">{c.name}</Link>
              <NoteFlag show={c.hasNotes} />
              {c.city && <span className="muted"> · {c.city}</span>}
              <StatusTag status={c.status} />
              {c.about && <div className="row-about">{c.about}</div>}
              <div className="row-meta">
                {c.calledAt && <span>☎︎ Ringd {formatDay(new Date(c.calledAt))}</span>}
                {c.mailedAt && <span>✉︎ Mailad {formatDay(new Date(c.mailedAt))}</span>}
                {c.formAt && <span>✎︎ Formulär {formatDay(new Date(c.formAt))}</span>}
                {c.next_call_date && <span>Återkomst {formatDay(c.next_call_date)}</span>}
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
