begin;
insert into auth.users (id, aud, role, email, encrypted_password, created_at, updated_at)
values ('af000000-0000-4000-8000-000000000091', 'authenticated', 'authenticated', 'vp-vista-test@example.invalid', '', now(), now());
set local role authenticated;
select set_config('request.jwt.claim.sub', 'af000000-0000-4000-8000-000000000091', true);
do $$
declare
  seleccion text;
  vista jsonb;
begin
  foreach seleccion in array array['["Cognitiva"]','["TDAH"]','["Movilidad reducida"]','["Auditiva"]','["Del habla"]','["Visual"]','["Baja visión"]','["Ceguera"]','["Cognitiva","Movilidad reducida"]'] loop
    perform public.vp_guardar_perfil_personalizado(jsonb_build_object('nombre','Prueba','apellido','Titular','rol','Persona usuaria del comunicador','discapacidad',seleccion,'acceso','Por definir','apoyo','','habla','Hablo con dificultad'));
    select accessibility->'vistaComunicador' into vista from public.vp_preferences where owner_id=auth.uid();
    if vista is null or jsonb_array_length(vista->'categorias') = 0 then
      raise exception 'No hay categorías para %', seleccion;
    end if;
    if seleccion like '%Movilidad reducida%' and (vista->>'barrido' <> 'true' or vista->>'mirada' <> 'true') then
      raise exception 'Faltan herramientas de movilidad';
    end if;
    if seleccion in ('["Movilidad reducida"]','["Visual"]','["Baja visión"]','["Ceguera"]','["Del habla"]') and vista->>'dictado' <> 'true' then
      raise exception 'Falta dictado para %', seleccion;
    end if;
    if seleccion in ('["Cognitiva"]','["Auditiva"]') and vista->>'dictado' <> 'false' then
      raise exception 'Dictado inesperado para %', seleccion;
    end if;
    if seleccion = '["Ceguera"]' and vista->>'ceguera' <> 'true' then raise exception 'Falta vista de ceguera'; end if;
    if seleccion = '["TDAH"]' and not exists(select 1 from public.vp_preferences where owner_id=auth.uid() and accessibility @> '{"sencillo":true,"controles":true,"vistaComunicador":{"barrido":false}}') then raise exception 'Faltan ajustes de TDAH'; end if;
    if seleccion = '["Cognitiva","Movilidad reducida"]' and not (vista->'categorias' @> '["Palabras","Necesidades","Sentimientos","Decisiones","Ayuda"]'::jsonb) then
      raise exception 'La combinación perdió categorías';
    end if;
  end loop;
  perform public.vp_guardar_perfil_personalizado(jsonb_build_object('nombre','Prueba','apellido','Titular','rol','Persona usuaria del comunicador','discapacidad','["Del habla","Visual","Movilidad reducida"]','acceso','Por definir','apoyo','','habla','No hablo'));
  if (select accessibility->'vistaComunicador'->>'dictado' from public.vp_preferences where owner_id=auth.uid()) <> 'false' then raise exception 'El dictado se activó para No hablo'; end if;
  if not exists (select 1 from public.vp_preferences where owner_id=auth.uid() and accessibility @> '{"contraste":"high","tamano":"150"}') then raise exception 'Faltan ajustes visuales'; end if;
  begin
    perform public.vp_guardar_perfil_personalizado(jsonb_build_object('nombre','Prueba','apellido','Titular','rol','Persona usuaria del comunicador','discapacidad','[]','acceso','Por definir','apoyo',''));
    raise exception 'Se aceptó una selección vacía';
  exception when raise_exception then if sqlerrm = 'Se aceptó una selección vacía' then raise; end if; end;
end $$;
rollback;
