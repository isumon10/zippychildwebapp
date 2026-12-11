create table if not exists public.site_config (
  id text primary key,
  draft_config jsonb not null default '{}'::jsonb,
  published_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.books (
  id text primary key,
  slug text unique,
  status text not null default 'draft',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.series (
  id text primary key,
  slug text unique,
  status text not null default 'draft',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id text primary key,
  slug text unique,
  status text not null default 'draft',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_sheets (
  id text primary key,
  title jsonb not null default '{}'::jsonb,
  subject text not null,
  age_group text,
  description jsonb not null default '{}'::jsonb,
  thumbnail_url text,
  pdf_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_pages (
  id text primary key,
  slug text unique,
  status text not null default 'draft',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.site_config enable row level security;
alter table public.books enable row level security;
alter table public.series enable row level security;
alter table public.articles enable row level security;
alter table public.activity_sheets enable row level security;
alter table public.cms_pages enable row level security;

grant select on public.activity_sheets to anon, authenticated;
grant all on public.activity_sheets to service_role;

drop policy if exists "Public can read published activity sheets" on public.activity_sheets;
create policy "Public can read published activity sheets"
  on public.activity_sheets
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Service role can manage activity sheets" on public.activity_sheets;
create policy "Service role can manage activity sheets"
  on public.activity_sheets
  for all
  to service_role
  using (true)
  with check (true);

create index if not exists activity_sheets_subject_status_idx
  on public.activity_sheets (subject, status);
