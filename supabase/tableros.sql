create table public.vp_boards (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  board jsonb not null default '[]'::jsonb check (jsonb_typeof(board) = 'array')
);
alter table public.vp_boards enable row level security;
revoke all on public.vp_boards from anon, authenticated;
grant select, insert, update on public.vp_boards to authenticated;
create policy board_select on public.vp_boards for select to authenticated using (
  (select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_boards.owner_id and s.supporter_id = (select auth.uid())));
create policy board_insert on public.vp_boards for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy board_update on public.vp_boards for update to authenticated using (
  (select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_boards.owner_id and s.supporter_id = (select auth.uid())))
  with check ((select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_boards.owner_id and s.supporter_id = (select auth.uid())));
revoke update on public.vp_boards from authenticated;
grant update (board) on public.vp_boards to authenticated;
