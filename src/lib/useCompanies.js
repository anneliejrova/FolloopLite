import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { describeCompany } from './companyInfo';

// Loads all companies with contacts and notes, plus derived facts. reload() fetches again.
export function useCompanies() {
  const [companies, setCompanies] = useState(null);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    const { data, error } = await supabase
      .from('companies')
      .select('*, contacts(id, name, title, direct_phone, is_primary), notes(kind, channel, created_at)');
    if (error) setError(error.message);
    else setCompanies(data.map((c) => describeCompany(c)));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { companies, error, reload };
}
