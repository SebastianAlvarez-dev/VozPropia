alter table public.vp_profiles add column if not exists habla text;
grant update (habla) on public.vp_profiles to authenticated;
-- Guarda el perfil y los ajustes en una sola transacción con los permisos del usuario.
create or replace function public.vp_guardar_perfil_personalizado(datos jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  uid uuid := auth.uid();
  opciones jsonb;
  simplificado boolean;
  movilidad boolean;
  categorias jsonb;
  vista jsonb;
begin
  if uid is null or datos->>'rol' <> 'Persona usuaria del comunicador' then
    raise exception 'Perfil no válido';
  end if;
  opciones := (datos->>'discapacidad')::jsonb;
  if jsonb_typeof(opciones) <> 'array' or jsonb_array_length(opciones) = 0 or exists (
    select 1 from jsonb_array_elements_text(opciones) valor
    where valor not in ('Cognitiva', 'TDAH', 'Movilidad reducida', 'Auditiva', 'Del habla', 'Visual', 'Baja visión', 'Ceguera')
  ) then raise exception 'Selección no válida'; end if;
  if opciones ? 'Del habla' and coalesce(datos->>'habla', '') not in ('No hablo', 'Hablo con dificultad') then raise exception 'Indica cómo te comunicas'; end if;
  simplificado := opciones ? 'Cognitiva' or opciones ? 'TDAH';
  movilidad := opciones ? 'Movilidad reducida';
  select coalesce(jsonb_agg(nombre order by posicion), '[]'::jsonb) into categorias
  from (values
    (1, 'Palabras', simplificado or opciones ? 'Auditiva' or opciones ? 'Del habla' or (opciones ? 'Visual' or opciones ? 'Baja visión' or opciones ? 'Ceguera')),
    (2, 'Personas', opciones ? 'Auditiva' or opciones ? 'Del habla' or (opciones ? 'Visual' or opciones ? 'Baja visión' or opciones ? 'Ceguera')),
    (3, 'Necesidades', movilidad or simplificado or opciones ? 'Del habla' or (opciones ? 'Visual' or opciones ? 'Baja visión' or opciones ? 'Ceguera')),
    (4, 'Sentimientos', simplificado or opciones ? 'Del habla' or (opciones ? 'Visual' or opciones ? 'Baja visión' or opciones ? 'Ceguera')),
    (5, 'Decisiones', movilidad or simplificado or opciones ? 'Auditiva' or opciones ? 'Del habla' or (opciones ? 'Visual' or opciones ? 'Baja visión' or opciones ? 'Ceguera')),
    (6, 'Ayuda', movilidad or opciones ? 'Auditiva' or opciones ? 'Del habla' or (opciones ? 'Visual' or opciones ? 'Baja visión' or opciones ? 'Ceguera'))
  ) as disponibles(posicion, nombre, incluir) where incluir;
  vista := case when jsonb_array_length(opciones) = 0 then 'null'::jsonb else
    jsonb_build_object('categorias', categorias, 'ceguera', opciones ? 'Ceguera', 'barrido', movilidad, 'mirada', movilidad, 'dictado', (not (opciones ? 'Del habla' and datos->>'habla' = 'No hablo') and (movilidad or (opciones ? 'Visual' or opciones ? 'Baja visión' or opciones ? 'Ceguera') or (opciones ? 'Del habla' and datos->>'habla' = 'Hablo con dificultad')))) end;
  insert into public.vp_profiles (user_id, nombre, apellido, rol, discapacidad, acceso, apoyo, habla)
  values (uid, datos->>'nombre', datos->>'apellido', datos->>'rol', datos->>'discapacidad', datos->>'acceso', datos->>'apoyo', datos->>'habla')
  on conflict (user_id) do update set nombre = excluded.nombre, apellido = excluded.apellido,
    rol = excluded.rol, discapacidad = excluded.discapacidad, acceso = excluded.acceso, apoyo = excluded.apoyo, habla = excluded.habla;
  insert into public.vp_preferences (owner_id, accessibility)
  values (uid, jsonb_build_object('botones', movilidad, 'sencillo', simplificado, 'vistaComunicador', vista) || case when opciones ? 'TDAH' then '{"controles":true}'::jsonb else '{}'::jsonb end || case when opciones ? 'Visual' or opciones ? 'Baja visión' then '{"contraste":"high","tamano":"150"}'::jsonb else '{}'::jsonb end)
  on conflict (owner_id) do update set accessibility = public.vp_preferences.accessibility || excluded.accessibility;
  if simplificado or opciones ? 'Del habla' then
    insert into public.vp_communication (owner_id, preferences)
    values (uid, jsonb_build_object('communication', 'Pictogramas y texto') || case when simplificado then '{"suggestions":false}'::jsonb else '{}'::jsonb end)
    on conflict (owner_id) do update set preferences = public.vp_communication.preferences || excluded.preferences;
  end if;
end $$;
revoke all on function public.vp_guardar_perfil_personalizado(jsonb) from public, anon;
grant execute on function public.vp_guardar_perfil_personalizado(jsonb) to authenticated;
