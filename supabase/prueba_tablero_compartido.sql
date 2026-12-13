begin;
insert into auth.users (id,aud,role,email,encrypted_password,created_at,updated_at) values
('af000000-0000-4000-8000-000000000001','authenticated','authenticated','vp-test-owner@example.invalid','',now(),now()),
('af000000-0000-4000-8000-000000000002','authenticated','authenticated','vp-test-support@example.invalid','',now(),now()),
('af000000-0000-4000-8000-000000000003','authenticated','authenticated','vp-test-other@example.invalid','',now(),now());
insert into public.vp_profiles(user_id,nombre,apellido,rol) values
('af000000-0000-4000-8000-000000000001','Titular','Ficticio','Persona usuaria del comunicador'),
('af000000-0000-4000-8000-000000000002','Apoyo','Ficticio','Familiar o cuidador de apoyo'),
('af000000-0000-4000-8000-000000000003','Otro','Ficticio','Persona usuaria del comunicador');
set local role authenticated;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
do $$ begin
  begin insert into public.vp_boards(owner_id,board) values (auth.uid(),'[]'); raise exception 'La titular pudo crear el tablero'; exception when insufficient_privilege then null; end;
end $$;
insert into public.vp_support(owner_id,supporter_id) values ('af000000-0000-4000-8000-000000000001','af000000-0000-4000-8000-000000000002');
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
insert into public.vp_boards(owner_id,board) values ('af000000-0000-4000-8000-000000000001','[{"name":"Prueba","items":[{"text":"Hola","icon":"💬","image":"data:image/png;base64,YQ=="}]}]');
do $$ declare n integer; begin
  select count(*) into n from public.vp_nombres_apoyo() where nombre='Titular'; if n <> 1 then raise exception 'nombre autorizado no visible'; end if;
  select count(*) into n from public.vp_profiles where user_id='af000000-0000-4000-8000-000000000001'; if n <> 0 then raise exception 'perfil privado expuesto'; end if;
  update public.vp_boards set board='[{"name":"Prueba","items":[{"text":"Hola","icon":"💬","image":"data:image/png;base64,YQ=="}]}]' where owner_id='af000000-0000-4000-8000-000000000001' and version=1; get diagnostics n=row_count; if n<>1 then raise exception 'guardado autorizado falló'; end if;
  update public.vp_boards set board='[]' where owner_id='af000000-0000-4000-8000-000000000001' and version=1; get diagnostics n=row_count; if n<>0 then raise exception 'versión anterior sobrescribió tablero'; end if;
end $$;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000003',true);
do $$ declare n integer; begin if exists(select 1 from public.vp_nombres_apoyo()) or exists(select 1 from public.vp_boards where owner_id='af000000-0000-4000-8000-000000000001') then raise exception 'acceso no autorizado'; end if; update public.vp_boards set board='[]' where owner_id='af000000-0000-4000-8000-000000000001'; get diagnostics n=row_count; if n<>0 then raise exception 'Modificación no autorizada'; end if; end $$;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
do $$ declare n integer; begin
  if not exists(select 1 from public.vp_boards where owner_id=auth.uid() and board @> '[{"name":"Prueba","items":[{"image":"data:image/png;base64,YQ=="}]}]') then raise exception 'La titular no ve el tablero o su imagen'; end if;
  update public.vp_boards set board='[]' where owner_id=auth.uid(); get diagnostics n=row_count; if n<>0 then raise exception 'La titular pudo modificar el tablero'; end if;
end $$;
delete from public.vp_support where owner_id=auth.uid();
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
do $$ declare n integer; begin if exists(select 1 from public.vp_nombres_apoyo()) or exists(select 1 from public.vp_boards where owner_id='af000000-0000-4000-8000-000000000001') then raise exception 'revocación fallida'; end if; update public.vp_boards set board='[]' where owner_id='af000000-0000-4000-8000-000000000001'; get diagnostics n=row_count; if n<>0 then raise exception 'El apoyo revocado pudo modificar'; end if; end $$;
rollback;
