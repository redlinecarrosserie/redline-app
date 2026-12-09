-- Redline Atelier v35 : données partagées entre les tablettes.
-- À exécuter une fois dans Supabase > SQL Editor avant d'ouvrir la nouvelle interface.

create table if not exists public.redline_workshop_state (
  id text primary key default 'main' check (id = 'main'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.redline_vehicle_app_data (
  vehicle_id uuid primary key references public.vehicles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.redline_workshop_state enable row level security;
alter table public.redline_vehicle_app_data enable row level security;

drop policy if exists "authenticated redline workshop state" on public.redline_workshop_state;
create policy "authenticated redline workshop state"
  on public.redline_workshop_state for all to authenticated
  using (true) with check (true);

drop policy if exists "authenticated redline vehicle app data" on public.redline_vehicle_app_data;
create policy "authenticated redline vehicle app data"
  on public.redline_vehicle_app_data for all to authenticated
  using (true) with check (true);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'redline_workshop_state'
    ) then
      execute 'alter publication supabase_realtime add table public.redline_workshop_state';
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'redline_vehicle_app_data'
    ) then
      execute 'alter publication supabase_realtime add table public.redline_vehicle_app_data';
    end if;
  end if;
end $$;
