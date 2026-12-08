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
alter table public.cms_pages enable row level security;
