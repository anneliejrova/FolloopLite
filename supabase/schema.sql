-- Companies: entered via SQL, edited from the company card.
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text, address text, website text, form_url text, phone text, email text,
  status text not null default 'active' check (status in ('active','declined','lia_done')),
  status_changed_at timestamptz,
  interest text check (interest in ('high','medium','low','none')),
  next_call_date date, next_call_time time, next_call_subject text, next_call_contact_name text,
  created_at timestamptz not null default now()
);
-- Hard duplicate rule: same name + city + address.
create unique index companies_unique on companies (lower(trim(name)), lower(trim(coalesce(city,''))), lower(trim(coalesce(address,''))));
-- Only one LIA at a time.
create unique index one_lia on companies (status) where status = 'lia_done';

create table contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  name text not null, title text, direct_phone text, email text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index one_primary on contacts (company_id) where is_primary;
create unique index contacts_unique on contacts (company_id, lower(trim(name)), coalesce(direct_phone,''), lower(coalesce(email,'')));

create table notes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  kind text not null default 'note' check (kind in ('note','no_answer','milestone')),
  channel text check (channel in ('call','email','form')),
  contact_id uuid references contacts on delete set null,
  contact_name text, body text,
  follow_up_date date, follow_up_time time, follow_up_subject text,
  created_at timestamptz not null default now()
);
create index notes_company on notes (company_id, created_at desc);

-- No login: the local app uses the anon key (in .env, which is git-ignored).
-- RLS stays on with an open policy so Supabase does not flag the tables.
alter table companies enable row level security;
alter table contacts enable row level security;
alter table notes enable row level security;
create policy anon_all on companies for all to anon using (true) with check (true);
create policy anon_all on contacts for all to anon using (true) with check (true);
create policy anon_all on notes for all to anon using (true) with check (true);

-- Make sure the app (anon role) can reach the tables via the Data API.
grant select, insert, update, delete on companies, contacts, notes to anon;