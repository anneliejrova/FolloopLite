import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router';
import { supabase } from './lib/supabase';
import Today from './pages/Today';
import CallQueue from './pages/CallQueue';
import Companies from './pages/Companies';
import CompanyCard from './pages/CompanyCard';

// Finds the company marked "LIA klar", if any. Checked again on every page change.
function useLiaCompany() {
  const location = useLocation();
  const [lia, setLia] = useState(undefined); // undefined = still loading, null = none

  useEffect(() => {
    supabase
      .from('companies')
      .select('id, name')
      .eq('status', 'lia_done')
      .maybeSingle()
      .then(({ data }) => setLia(data ?? null));
  }, [location.pathname]);

  return lia;
}

// App shell: sidebar navigation and the page routes. With a LIA, its card is the start page.
export default function App() {
  const lia = useLiaCompany();

  return (
    <div className="layout">
      <nav className="sidebar" aria-label="Huvudmeny">
        <p className="brand">Folloop Lite</p>
        {lia && <NavLink to={`/foretag/${lia.id}`} className="nav-lia">⭐ Min LIA – {lia.name}</NavLink>}
        <NavLink to={lia ? '/idag' : '/'} end>Idag</NavLink>
        <NavLink to="/ko">Kön</NavLink>
        <NavLink to="/foretag" end>Företag</NavLink>
      </nav>
      <main className="content">
        <Routes>
          <Route
            path="/"
            element={lia === undefined ? null : lia ? <Navigate to={`/foretag/${lia.id}`} replace /> : <Today />}
          />
          <Route path="/idag" element={<Today />} />
          <Route path="/ko" element={<CallQueue />} />
          <Route path="/foretag" element={<Companies />} />
          <Route path="/foretag/:id" element={<CompanyCard />} />
        </Routes>
      </main>
    </div>
  );
}
