create table public.vp_history_access (
  owner_id uuid not null,
  supporter_id uuid not null,
  primary key (owner_id, supporter_id),
  foreign key (owner_id, supporter_id) references public.vp_support(owner_id, supporter_id) on delete cascade
);
alter table public.vp_history_access enable row level security;
revoke all on public.vp_history_access from anon, authenticated;
grant select, insert, delete on public.vp_history_access to authenticated;
create policy history_access_read on public.vp_history_access for select to authenticated using ((select auth.uid()) in (owner_id, supporter_id));
create policy history_access_grant on public.vp_history_access for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy history_access_revoke on public.vp_history_access for delete to authenticated using ((select auth.uid()) = owner_id);
create policy history_support_read on public.vp_history for select to authenticated using (exists (select 1 from public.vp_history_access a where a.owner_id = vp_history.owner_id and a.supporter_id = (select auth.uid())));
