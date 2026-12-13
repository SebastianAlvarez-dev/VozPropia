drop policy if exists board_insert on public.vp_boards;
drop policy if exists board_update on public.vp_boards;
create policy board_insert on public.vp_boards for insert to authenticated with check (
  owner_id <> (select auth.uid()) and exists (select 1 from public.vp_support s where s.owner_id = vp_boards.owner_id and s.supporter_id = (select auth.uid()))
);
create policy board_update on public.vp_boards for update to authenticated using (
  owner_id <> (select auth.uid()) and exists (select 1 from public.vp_support s where s.owner_id = vp_boards.owner_id and s.supporter_id = (select auth.uid()))
) with check (
  owner_id <> (select auth.uid()) and exists (select 1 from public.vp_support s where s.owner_id = vp_boards.owner_id and s.supporter_id = (select auth.uid()))
);
