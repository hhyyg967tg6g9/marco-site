-- MARCO: схема базы данных
-- Вставь этот скрипт в Supabase → SQL Editor → New query → Run

create table deals (
  id uuid primary key default gen_random_uuid(),
  client text not null,
  type text not null default 'Дачный дом',
  stage text not null default 'Лид',
  price numeric,
  cost numeric,
  phone text,
  notes text,
  created_at timestamptz default now(),
  created_by uuid references auth.users(id) default auth.uid()
);

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default 'Поставщик контейнеров',
  phone text,
  messenger text,
  region text,
  notes text,
  created_at timestamptz default now(),
  created_by uuid references auth.users(id) default auth.uid()
);

create table shipments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  supplier_id uuid references suppliers(id) on delete set null,
  from_location text,
  size text not null default '20 фут',
  status text not null default 'Закуплен',
  price numeric,
  eta date,
  notes text,
  history jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  created_by uuid references auth.users(id) default auth.uid()
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount numeric not null,
  date date not null default current_date,
  category text not null default 'Постоянные',
  created_at timestamptz default now(),
  created_by uuid references auth.users(id) default auth.uid()
);

-- Row Level Security: любой залогиненный пользователь видит и меняет все записи
-- (это командный доступ для тебя и партнёра, не публичный)

alter table deals enable row level security;
alter table suppliers enable row level security;
alter table shipments enable row level security;
alter table expenses enable row level security;

create policy "authenticated full access" on deals
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "authenticated full access" on suppliers
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "authenticated full access" on shipments
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "authenticated full access" on expenses
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
