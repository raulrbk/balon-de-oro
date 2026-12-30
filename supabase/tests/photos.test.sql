begin;
\ir util/fixtures.psql
select plan(30);
-- En A: Ana (admin) ...a, Beto ...b, Carla ...c. En B: Diego (admin) ...d. "sin-grupo" es ...e
insert into public.players (id, group_id, display_name) values
  ('aaaaaaaa-0000-0000-0000-0000000000ff', 'aaaaaaaa-0000-0000-0000-000000000000', 'Rubén');

create function pg_temp.upload(path text) returns void language sql as $$
  insert into storage.objects (bucket_id, name) values ('fotos', path);
$$;
grant execute on function pg_temp.upload(text) to authenticated, anon;

select results_eq($$select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'fotos'$$, $$values (false, 512000::bigint, array['image/webp', 'image/png', 'image/jpeg'])$$, 'el almacén es privado, de 500 KB y solo admite imágenes');

-- Beto sube a su ficha y a ninguna más
select pg_temp.login('b');
select lives_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, 'cada persona sube a su ficha');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000c/1.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'no sube a la ficha de otro');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000ff/1.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'un miembro no sube a la de un invitado');
select throws_ok($$select pg_temp.upload('bbbbbbbb-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'no mezcla su ficha con otro grupo');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'no sube fuera de la carpeta');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/otra/1.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'no crea carpetas dentro');
select throws_ok($$select pg_temp.upload('suelta.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'no sube archivos sueltos');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('otro', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, null, null, 'la regla solo vale para este almacén');

-- Ana, admin: también a invitados, pero no en nombre de quien tiene cuenta
reset role;
select pg_temp.login('a');
select lives_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000ff/1.webp')$$, 'un admin sube la de un invitado');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/2.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'pero no la de alguien con cuenta');
select results_eq($$select count(*)::int from storage.objects where bucket_id = 'fotos'$$, $$values (2)$$, 'quien está en el grupo ve sus fotos');
select results_eq($$select private.can_remove_photo('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, $$values (true)$$, 'un admin puede quitar cualquier foto de su grupo');

select results_eq($$select private.can_remove_photo('aaaaaaaa-0000-0000-0000-000000000000/cccccccc-0000-0000-0000-000000000000/1.webp')$$, $$values (true)$$, 'los restos de una ficha borrada los limpia cualquiera del grupo');
select results_eq($$select private.can_remove_photo('bbbbbbbb-0000-0000-0000-000000000000/cccccccc-0000-0000-0000-000000000000/1.webp')$$, $$values (false)$$, 'pero no los de otro grupo');
select results_eq($$select private.can_remove_photo('bbbbbbbb-0000-0000-0000-000000000000/bbbbbbbb-0000-0000-0000-00000000000d/1.webp')$$, $$values (false)$$, 'ni las fotos de una ficha viva de otro grupo');

-- Quien no está en el grupo no las ve, ni pidiéndolas por su nombre
reset role;
select pg_temp.login('d');
select is_empty($$select 1 from storage.objects where bucket_id = 'fotos'$$, 'el admin de B no ve fotos de A');
select is_empty($$select 1 from storage.objects where name = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp'$$, 'tampoco con la dirección exacta');
select results_eq($$select private.can_remove_photo('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, $$values (false)$$, 'ni puede quitarlas');
reset role;
select pg_temp.login('e');
select is_empty($$select 1 from storage.objects where bucket_id = 'fotos'$$, 'sin grupo no se ve ninguna');

-- Un miembro no quita la de otro, y de baja no puede nada
reset role;
select pg_temp.login('c');
select results_eq($$select private.can_remove_photo('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, $$values (false)$$, 'un miembro no quita la foto de otro');
reset role;
update public.players set is_active = false where id = 'aaaaaaaa-0000-0000-0000-00000000000b';
select pg_temp.login('b');
select is_empty($$select 1 from storage.objects where bucket_id = 'fotos'$$, 'una persona de baja deja de ver las fotos');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/3.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'y no puede subir');

-- Sin sesión
reset role;
select pg_temp.anonymous();
select is_empty($$select 1 from storage.objects where bucket_id = 'fotos'$$, 'sin sesión no se ve ninguna');
select throws_ok($$select pg_temp.upload('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/4.webp')$$, '42501', 'new row violates row-level security policy for table "objects"', 'sin sesión no se sube');

-- Enlaces personales: solo los ven los admins del grupo de esa ficha
reset role;
insert into public.player_invites (player_id, token, expires_at) values ('aaaaaaaa-0000-0000-0000-0000000000ff', 'personal', now() + interval '1 day');
select pg_temp.login('a');
select results_eq('select token from public.player_invites', $$values ('personal')$$, 'el admin ve el enlace personal');
select throws_ok('delete from public.player_invites', '42501', null, 'pero no lo cambia a mano');
reset role;
select pg_temp.login('c');
select is_empty('select 1 from public.player_invites', 'un miembro no lo ve');
reset role;
select pg_temp.login('d');
select is_empty('select 1 from public.player_invites', 'el admin de otro grupo tampoco');

reset role;
select throws_ok($$update public.players set preferred_position = 'POR'$$, '23514', null, 'solo existen cuatro posiciones');

select * from finish();
rollback;
