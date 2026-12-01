create table public.vp_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  apellido text not null default '',
  rol text not null default 'Persona usuaria del comunicador',
  discapacidad text not null default 'No especificada',
  acceso text not null default 'Por definir',
  apoyo text not null default ''
);
create table public.vp_support (
  owner_id uuid not null references auth.users(id) on delete cascade,
  supporter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(owner_id, supporter_id),
  check(owner_id <> supporter_id)
);
create index vp_support_supporter_idx on public.vp_support(supporter_id);
create table public.vp_preferences (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  accessibility jsonb not null default '{}'::jsonb,
  voice jsonb not null default '{}'::jsonb,
  vocabulary jsonb not null default '[]'::jsonb,
  check(jsonb_typeof(accessibility) = 'object'),
  check(jsonb_typeof(voice) = 'object'),
  check(jsonb_typeof(vocabulary) = 'array')
);
alter table public.vp_profiles enable row level security;
alter table public.vp_support enable row level security;
alter table public.vp_preferences enable row level security;
revoke all on public.vp_profiles, public.vp_support, public.vp_preferences from anon, authenticated;
grant select, insert, update on public.vp_profiles to authenticated;
grant select, insert, delete on public.vp_support to authenticated;
grant select, insert, update on public.vp_preferences to authenticated;
create policy profile_select on public.vp_profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy profile_insert on public.vp_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy profile_update on public.vp_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy support_select on public.vp_support for select to authenticated using ((select auth.uid()) in (owner_id,supporter_id));
create policy support_insert on public.vp_support for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy support_delete on public.vp_support for delete to authenticated using ((select auth.uid()) = owner_id);
create policy prefs_select on public.vp_preferences for select to authenticated using (
  (select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_preferences.owner_id and s.supporter_id = (select auth.uid())));
create policy prefs_insert on public.vp_preferences for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy prefs_update on public.vp_preferences for update to authenticated using (
  (select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_preferences.owner_id and s.supporter_id = (select auth.uid())))
  with check ((select auth.uid()) = owner_id or exists(select 1 from public.vp_support s where s.owner_id = vp_preferences.owner_id and s.supporter_id = (select auth.uid())));
revoke update on public.vp_preferences from authenticated;
grant update (accessibility, voice, vocabulary) on public.vp_preferences to authenticated;
revoke update on public.vp_profiles from authenticated;
grant update (nombre, apellido, rol, discapacidad, acceso, apoyo) on public.vp_profiles to authenticated;
