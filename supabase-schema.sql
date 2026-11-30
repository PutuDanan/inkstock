-- InkStock Supabase schema
-- Run this in Supabase SQL Editor.

create table if not exists public.inkstock_products (
  id uuid primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  series text not null,
  color text not null,
  code text,
  printer text,
  stock integer not null default 0 check (stock >= 0),
  min integer not null default 2 check (min >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.inkstock_transactions (
  id uuid primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  product_id uuid,
  product_label text,
  type text not null check (type in ('in','out')),
  qty integer not null check (qty > 0),
  date date not null,
  requester text,
  note text,
  created_at timestamptz not null default now()
);

alter table public.inkstock_products enable row level security;
alter table public.inkstock_transactions enable row level security;

create policy "products owner select" on public.inkstock_products
for select using (auth.uid() = owner);
create policy "products owner insert" on public.inkstock_products
for insert with check (auth.uid() = owner);
create policy "products owner update" on public.inkstock_products
for update using (auth.uid() = owner) with check (auth.uid() = owner);
create policy "products owner delete" on public.inkstock_products
for delete using (auth.uid() = owner);

create policy "transactions owner select" on public.inkstock_transactions
for select using (auth.uid() = owner);
create policy "transactions owner insert" on public.inkstock_transactions
for insert with check (auth.uid() = owner);
create policy "transactions owner update" on public.inkstock_transactions
for update using (auth.uid() = owner) with check (auth.uid() = owner);
create policy "transactions owner delete" on public.inkstock_transactions
for delete using (auth.uid() = owner);

-- Optional: index to speed up owner-filtered queries
create index if not exists inkstock_products_owner_idx on public.inkstock_products(owner);
create index if not exists inkstock_transactions_owner_idx on public.inkstock_transactions(owner);
