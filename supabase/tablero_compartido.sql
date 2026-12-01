alter table public.vp_boards add column if not exists version bigint not null default 1;
create or replace function vp_private.incrementar_version_tablero() returns trigger language plpgsql set search_path = '' as $$
begin new.version := old.version + 1; return new; end $$;
drop trigger if exists vp_version_tablero on public.vp_boards;
create trigger vp_version_tablero before update on public.vp_boards for each row execute function vp_private.incrementar_version_tablero();
create or replace function public.vp_nombres_apoyo() returns table(user_id uuid, nombre text, apellido text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.nombre, p.apellido from public.vp_profiles p
  where auth.uid() is not null and exists (select 1 from public.vp_support s where (s.owner_id = auth.uid() and s.supporter_id = p.user_id) or (s.supporter_id = auth.uid() and s.owner_id = p.user_id));
$$;
revoke all on function public.vp_nombres_apoyo() from public, anon;
grant execute on function public.vp_nombres_apoyo() to authenticated;
