import { NavLink, Route, Routes } from 'react-router';
import Today from './pages/Today';
import CallQueue from './pages/CallQueue';
import Companies from './pages/Companies';
import CompanyCard from './pages/CompanyCard';

// App shell: sidebar navigation and the page routes.
export default function App() {
  return (
    <div className="layout">
      <nav className="sidebar" aria-label="Huvudmeny">
        <p className="brand">Folloop Lite</p>
        <NavLink to="/" end>Idag</NavLink>
        <NavLink to="/telefonkon">Telefonkön</NavLink>
        <NavLink to="/foretag">Företag</NavLink>
      </nav>
      <main className="content">
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/telefonkon" element={<CallQueue />} />
          <Route path="/foretag" element={<Companies />} />
          <Route path="/foretag/:id" element={<CompanyCard />} />
        </Routes>
      </main>
    </div>
  );
}