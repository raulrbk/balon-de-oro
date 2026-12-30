begin;
\ir util/fixtures.psql
select plan(33);
insert into public.players (id, group_id, display_name) values
  ('aaaaaaaa-0000-0000-0000-0000000000ff', 'aaaaaaaa-0000-0000-0000-000000000000', 'Rubén');
insert into storage.objects (bucket_id, name) values
  ('fotos', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp'),
  ('fotos', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/2.webp'),
  ('fotos', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000c/1.webp'),
  ('fotos', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000ff/1.webp');

-- Beto: lo suyo sí, lo de los demás no
select pg_temp.login('b');
select lives_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', '  Beto  R. ', 'DEF')$$, 'cada persona edita su ficha');
select results_eq($$select display_name, preferred_position from public.players where user_id = auth.uid()$$, $$values ('Beto R.', 'DEF')$$, 'se guardan nombre y posición');
select lives_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', 'Beto', null)$$, 'la posición es opcional');
select lives_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', 'BETO', 'MID')$$, 'puede cambiar solo las mayúsculas del suyo');
select throws_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', 'ana', 'DEF')$$, 'P0001', 'name_taken', 'no repite el nombre de otro');
select throws_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', ' ', 'DEF')$$, 'P0001', 'name_invalid', 'no se queda sin nombre');
select throws_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', 'Beto', 'POR')$$, 'P0001', 'position_invalid', 'la posición tiene que existir');
select throws_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000c', 'X', null)$$, 'P0001', 'not_admin', 'un miembro no edita a otro');
select throws_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-0000000000ff', 'X', null)$$, 'P0001', 'not_admin', 'ni a un invitado');
select throws_ok($$select public.add_guest('aaaaaaaa-0000-0000-0000-000000000000', 'Nuevo', null)$$, 'P0001', 'not_admin', 'un miembro no añade invitados');

-- Fotos de Beto
select results_eq($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, $$values (null::text)$$, 'pone su primera foto');
select results_eq($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/2.webp')$$, $$values ('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, 'al cambiarla, dice cuál hay que borrar');
select throws_ok($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/9.webp')$$, 'P0001', 'photo_invalid', 'la foto tiene que estar subida');
select throws_ok($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000c/1.webp')$$, 'P0001', 'photo_invalid', 'no usa la foto de otro');
select throws_ok($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-00000000000c', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000c/1.webp')$$, 'P0001', 'photo_invalid', 'no pone la foto de otro');
select throws_ok($$select public.clear_player_photo('aaaaaaaa-0000-0000-0000-00000000000c')$$, 'P0001', 'not_admin', 'no quita la foto de otro');

-- Ana, admin
reset role;
select pg_temp.login('a');
select lives_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000c', 'Carla G.', 'FWD')$$, 'un admin edita a cualquiera de su grupo');
select throws_ok($$select public.update_player('bbbbbbbb-0000-0000-0000-00000000000d', 'X', null)$$, 'P0001', 'not_admin', 'pero no a los de otro');
select throws_ok($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-00000000000c', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000c/1.webp')$$, 'P0001', 'photo_invalid', 'un admin no pone la cara de alguien con cuenta');
select lives_ok($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-0000000000ff', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-0000000000ff/1.webp')$$, 'sí la de un invitado');
select results_eq($$select public.clear_player_photo('aaaaaaaa-0000-0000-0000-00000000000b')$$, $$values ('aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/2.webp')$$, 'un admin quita la foto de cualquiera');
select results_eq($$select photo_path from public.players where id = 'aaaaaaaa-0000-0000-0000-00000000000b'$$, $$values (null::text)$$, 'y la ficha se queda sin foto');
select lives_ok($$select public.add_guest('aaaaaaaa-0000-0000-0000-000000000000', ' Santi ', 'GK')$$, 'un admin añade un invitado');
select results_eq($$select display_name, preferred_position, user_id, is_active from public.players where display_name = 'Santi'$$, $$values ('Santi', 'GK', null::uuid, true)$$, 'con su nombre y posición, sin cuenta');
select throws_ok($$select public.add_guest('aaaaaaaa-0000-0000-0000-000000000000', 'santi', null)$$, 'P0001', 'name_taken', 'sin repetir nombres');
select throws_ok($$select public.add_guest('aaaaaaaa-0000-0000-0000-000000000000', 'Otro', 'X')$$, 'P0001', 'position_invalid', 'ni inventar posiciones');
select throws_ok($$select public.add_guest('bbbbbbbb-0000-0000-0000-000000000000', 'X', null)$$, 'P0001', 'not_admin', 'ni añadirlos en otro grupo');

-- De baja no se edita
select public.remove_member('aaaaaaaa-0000-0000-0000-00000000000b');
reset role;
select pg_temp.login('b');
select throws_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', 'Beto', null)$$, 'P0001', 'not_admin', 'una persona de baja no edita su ficha');

-- Sin sesión
reset role;
select pg_temp.anonymous();
select throws_ok($$select public.update_player('aaaaaaaa-0000-0000-0000-00000000000b', 'X', null)$$, '42501', 'permission denied for function update_player', 'sin sesión no se edita');
select throws_ok($$select public.set_player_photo('aaaaaaaa-0000-0000-0000-00000000000b', 'x')$$, '42501', 'permission denied for function set_player_photo', 'sin sesión no se pone foto');
select throws_ok($$select public.clear_player_photo('aaaaaaaa-0000-0000-0000-00000000000b')$$, '42501', 'permission denied for function clear_player_photo', 'sin sesión no se quita');
select throws_ok($$select public.add_guest('aaaaaaaa-0000-0000-0000-000000000000', 'X', null)$$, '42501', 'permission denied for function add_guest', 'sin sesión no se añade');

reset role;
select results_eq($$select count(*)::int from public.players where group_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values (2)$$, 'el otro grupo sigue igual');
select * from finish();
rollback;
