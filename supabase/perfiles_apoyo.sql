alter table public.vp_profiles add column if not exists rol_cambiado_en timestamptz;
create schema if not exists vp_private;
revoke all on schema vp_private from public, anon, authenticated;

create or replace function vp_private.controlar_perfil() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.rol not in ('Persona usuaria del comunicador', 'Familiar o cuidador de apoyo', 'Profesional de apoyo en comunicación') then
    raise exception 'Selecciona un tipo de perfil válido.' using errcode = '23514';
  end if;
  if tg_op = 'INSERT' then
    new.rol_cambiado_en := now();
  elsif new.rol is distinct from old.rol then
    if old.rol_cambiado_en is not null and now() < old.rol_cambiado_en + interval '6 months' then
      raise exception 'El tipo de perfil solo puede cambiarse cada seis meses.' using errcode = '23514';
    end if;
    new.rol_cambiado_en := now();
  else
    new.rol_cambiado_en := old.rol_cambiado_en;
  end if;
  return new;
end $$;
drop trigger if exists vp_controlar_perfil on public.vp_profiles;
create trigger vp_controlar_perfil before insert or update on public.vp_profiles for each row execute function vp_private.controlar_perfil();

create or replace function vp_private.validar_apoyo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or auth.uid() <> new.owner_id or new.owner_id = new.supporter_id then
    raise exception 'No se pudo autorizar la cuenta de apoyo.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.vp_profiles p where p.user_id = new.owner_id and length(trim(p.nombre)) > 0 and length(trim(p.apellido)) > 0 and p.rol in ('Persona usuaria del comunicador', 'Familiar o cuidador de apoyo', 'Profesional de apoyo en comunicación'))
    or not exists (select 1 from public.vp_profiles p where p.user_id = new.supporter_id and length(trim(p.nombre)) > 0 and length(trim(p.apellido)) > 0 and p.rol in ('Familiar o cuidador de apoyo', 'Profesional de apoyo en comunicación')) then
    raise exception 'No se pudo autorizar. Ambas cuentas necesitan un perfil completo y la cuenta de apoyo debe declarar un perfil de apoyo.' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function vp_private.validar_apoyo() from public, anon, authenticated;
drop trigger if exists vp_validar_apoyo on public.vp_support;
create trigger vp_validar_apoyo before insert on public.vp_support for each row execute function vp_private.validar_apoyo();
