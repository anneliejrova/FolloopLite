import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { supabase } from '../lib/supabase';
import { shortUrl, toHref } from '../lib/formatters';
import Phone from '../components/Phone';
import NoteFlag from '../components/NoteFlag';

// Lists all companies. Search, filters and the mail/form buttons are added in step 3.
export default function Companies() {
  const [companies, setCompanies] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    supabase
      .from('companies')
      .select('id, name, city, website, phone, notes(kind)')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setCompanies(data);
      });
  }, []);

  return (
    <section>
      <h1>Företag</h1>
      {error && <p className="error">Fel: {error}</p>}
      <ul className="list">
        {companies.map((c) => (
          <li key={c.id} className="row company-row">
            <div>
              <Link to={`/foretag/${c.id}`} className="row-title">{c.name}</Link>
              <NoteFlag show={c.notes.some((n) => n.kind === 'note')} />
              {c.city && <span className="muted"> · {c.city}</span>}
            </div>
            <div className="row-website">
              {c.website && (
                <a href={toHref(c.website)} target="_blank" rel="noreferrer">
                  {shortUrl(c.website)} ↗
                </a>
              )}
            </div>
            <Phone number={c.phone} />
          </li>
        ))}
      </ul>
    </section>
  );
}
