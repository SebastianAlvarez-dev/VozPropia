begin;
insert into auth.users (id, aud, role, email, encrypted_password, created_at, updated_at) values
('af000000-0000-4000-8000-000000000001','authenticated','authenticated','vp-test-owner@example.invalid','',now(),now()),
('af000000-0000-4000-8000-000000000002','authenticated','authenticated','vp-test-support@example.invalid','',now(),now());
insert into public.vp_profiles(user_id,nombre,apellido,rol) values
('af000000-0000-4000-8000-000000000001','Prueba','Titular','Persona usuaria del comunicador'),
('af000000-0000-4000-8000-000000000002','Prueba','','Familiar o cuidador de apoyo');
insert into public.vp_history(owner_id,message) values ('af000000-0000-4000-8000-000000000001','Frase ficticia');
set local role authenticated;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
do $$ begin
  begin update public.vp_profiles set rol='Familiar o cuidador de apoyo' where user_id=auth.uid(); raise exception 'El cambio anticipado fue aceptado'; exception when check_violation then null; end;
  update public.vp_profiles set nombre='Prueba editada' where user_id=auth.uid();
end $$;
do $$ begin
  begin insert into public.vp_support(owner_id,supporter_id) values ('af000000-0000-4000-8000-000000000001','af000000-0000-4000-8000-000000000002'); raise exception 'Autorizó perfil incompleto'; exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
update public.vp_profiles set apellido='Apoyo' where user_id=auth.uid();
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
insert into public.vp_support(owner_id,supporter_id) values ('af000000-0000-4000-8000-000000000001','af000000-0000-4000-8000-000000000002');
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
do $$ begin if exists(select 1 from public.vp_history where owner_id='af000000-0000-4000-8000-000000000001') then raise exception 'Historial visible sin permiso'; end if; end $$;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
insert into public.vp_history_access(owner_id,supporter_id) values ('af000000-0000-4000-8000-000000000001','af000000-0000-4000-8000-000000000002');
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
do $$ declare n integer; begin
  select count(*) into n from public.vp_history where owner_id='af000000-0000-4000-8000-000000000001'; if n <> 1 then raise exception 'Lectura autorizada fallida'; end if;
  delete from public.vp_history where owner_id='af000000-0000-4000-8000-000000000001'; get diagnostics n = row_count; if n <> 0 then raise exception 'Apoyo pudo borrar historial'; end if;
  begin insert into public.vp_history(owner_id,message) values ('af000000-0000-4000-8000-000000000001','No permitido'); raise exception 'Apoyo pudo escribir historial'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
delete from public.vp_history_access where owner_id=auth.uid();
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
do $$ begin if exists(select 1 from public.vp_history where owner_id='af000000-0000-4000-8000-000000000001') then raise exception 'Revocación de historial fallida'; end if; end $$;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
insert into public.vp_history_access(owner_id,supporter_id) values ('af000000-0000-4000-8000-000000000001','af000000-0000-4000-8000-000000000002');
delete from public.vp_support where owner_id=auth.uid();
do $$ begin if exists(select 1 from public.vp_history_access where owner_id=auth.uid()) then raise exception 'Revocación de apoyo no eliminó acceso al historial'; end if; end $$;
rollback;
