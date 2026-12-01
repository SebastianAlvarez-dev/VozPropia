-- El historial es privado: una autorización de apoyo nunca concede acceso.
create table if not exists public.vp_history (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message text not null check (char_length(trim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.vp_history enable row level security;
revoke all on public.vp_history from anon, authenticated;
grant select, insert, delete on public.vp_history to authenticated;
create policy history_select on public.vp_history for select to authenticated using ((select auth.uid()) = owner_id);
create policy history_insert on public.vp_history for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy history_delete on public.vp_history for delete to authenticated using ((select auth.uid()) = owner_id);
create index vp_history_owner_created_idx on public.vp_history(owner_id, created_at desc);
