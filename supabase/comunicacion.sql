create table public.vp_communication (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object')
);
alter table public.vp_communication enable row level security;
revoke all on public.vp_communication from anon, authenticated;
grant select, insert, update on public.vp_communication to authenticated;
create policy communication_select on public.vp_communication for select to authenticated using (
  (select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_communication.owner_id and s.supporter_id = (select auth.uid())));
create policy communication_insert on public.vp_communication for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy communication_update on public.vp_communication for update to authenticated using (
  (select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_communication.owner_id and s.supporter_id = (select auth.uid())))
  with check ((select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_communication.owner_id and s.supporter_id = (select auth.uid())));
revoke update on public.vp_communication from authenticated;
grant update (preferences) on public.vp_communication to authenticated;
