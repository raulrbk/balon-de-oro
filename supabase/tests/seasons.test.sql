begin;
\ir util/fixtures.psql
select plan(49);

-- Un miembro que no es admin no la empieza
select pg_temp.login('b');
select throws_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', '2027')$$, 'P0001', 'not_admin', 'un miembro no empieza la temporada');

-- Ana, admin: la primera, con los valores de partida
reset role;
select pg_temp.login('a');
select throws_ok($$select public.start_season('bbbbbbbb-0000-0000-0000-000000000000', '2027')$$, 'P0001', 'not_admin', 'un admin no la empieza en otro grupo');
select throws_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', '  ')$$, 'P0001', 'name_invalid', 'necesita un nombre');
select throws_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', repeat('x', 31))$$, 'P0001', 'name_invalid', 'que no sea demasiado largo');
select lives_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', ' Liga  2027 ')$$, 'un admin empieza la temporada');
select results_eq(
  'select name, pts_win, pts_draw, pts_goal, pts_assist, pts_own_goal, pts_clean_sheet, pts_mvp, min_attendance, voting_hours, closed_at from public.seasons',
  $$values ('Liga 2027', 3, 1, 2, 1, -1, 2, 3, 50, 48, null::timestamptz)$$,
  'la primera nace abierta y con los puntos de partida');
select throws_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', 'Otra')$$, 'P0001', 'season_open', 'no caben dos abiertas');

-- La siguiente copia los puntos de la última, no los de partida ni los de una más antigua
reset role;
update public.seasons set closed_at = clock_timestamp(), pts_goal = 5, pts_own_goal = 0, min_attendance = 30, voting_hours = 24;
insert into public.seasons (group_id, name, started_at, closed_at, pts_goal)
values ('aaaaaaaa-0000-0000-0000-000000000000', 'Antigua', now() - interval '1 year', now() - interval '1 month', 9);
select pg_temp.login('a');
select throws_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', 'LIGA 2027')$$, 'P0001', 'season_name_taken', 'no se repite el nombre de otra temporada');
select lives_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', 'Liga 2028')$$, 'cerrada la anterior, empieza otra');
select results_eq(
  $$select pts_win, pts_goal, pts_own_goal, min_attendance, voting_hours from public.seasons where closed_at is null$$,
  $$values (3, 5, 0, 30, 24)$$, 'conserva los puntos de la última');

-- La tabla se defiende sola, aunque una función se equivocara
reset role;
select throws_ok($$insert into public.seasons (group_id, name) values ('aaaaaaaa-0000-0000-0000-000000000000', 'X')$$, '23505', null, 'un índice impide dos abiertas');
select throws_ok('update public.seasons set pts_goal = 21', '23514', null, 'los puntos tienen un máximo');
select throws_ok('update public.seasons set pts_own_goal = 1', '23514', null, 'un gol en propia no suma');
select throws_ok('update public.seasons set min_attendance = 101', '23514', null, 'el mínimo es un porcentaje');
select throws_ok('update public.seasons set voting_hours = 0', '23514', null, 'siempre hay tiempo para votar');

-- Aislamiento
insert into public.seasons (group_id, name) values ('bbbbbbbb-0000-0000-0000-000000000000', 'De B');
select pg_temp.login('b');
select results_eq('select name from public.seasons order by started_at', $$values ('Antigua'), ('Liga 2027'), ('Liga 2028')$$, 'un miembro ve las de su grupo y ninguna más');
select throws_ok('update public.seasons set pts_goal = 1', '42501', null, 'nadie cambia una a mano');
reset role;
select pg_temp.login('c');
select results_eq($$select name from public.seasons where group_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values ('De B')$$, 'quien está en los dos grupos ve también las del otro');
reset role;
select pg_temp.login('e');
select is_empty('select * from public.seasons', 'sin grupo no se ve ninguna');
reset role;
update public.players set is_active = false where display_name = 'Beto';
select pg_temp.login('b');
select is_empty('select * from public.seasons', 'una persona de baja deja de verlas');
reset role;
select pg_temp.anonymous();
select throws_ok('select * from public.seasons', '42501', 'permission denied for table seasons', 'sin sesión no se leen');
select throws_ok($$select public.start_season('aaaaaaaa-0000-0000-0000-000000000000', 'X')$$, '42501', 'permission denied for function start_season', 'ni se empiezan');

-- Cambiar nombre y puntos
reset role;
delete from public.seasons;
insert into public.seasons (id, group_id, name) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'De A'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'De B');
insert into public.seasons (group_id, name, started_at, closed_at) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'Antigua', now() - interval '1 year', now() - interval '1 month');
select pg_temp.login('c');
select throws_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', 'X', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'not_admin', 'un miembro no cambia los puntos');
reset role;
select pg_temp.login('a');
select throws_ok($$select public.update_season('bbbbbbbb-0000-0000-0000-000000000001', 'X', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'not_admin', 'un admin no cambia los de otro grupo');
select throws_ok($$select public.update_season('cccccccc-0000-0000-0000-000000000001', 'X', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'not_admin', 'una temporada inventada da la misma respuesta');
select lives_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', ' Liga  A ', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'un admin los cambia');
select results_eq(
  $$select name, pts_win, pts_draw, pts_goal, pts_assist, pts_own_goal, pts_clean_sheet, pts_mvp, min_attendance, voting_hours from public.seasons where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  $$values ('Liga A', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'cada valor va a su sitio');
select throws_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', 'antigua', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'season_name_taken', 'no usa el nombre de otra');
select throws_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', ' ', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'name_invalid', 'no se queda sin nombre');
select throws_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', 'Liga A', 21, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'season_values_invalid', 'fuera de los límites no se guarda');
select throws_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', 'Liga A', null, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'season_values_invalid', 'ni con un valor vacío');
reset role;
update public.seasons set closed_at = clock_timestamp() where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select pg_temp.login('a');
select throws_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', 'Liga A', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, 'P0001', 'season_closed', 'una cerrada no se cambia');
reset role;
select pg_temp.anonymous();
select throws_ok($$select public.update_season('aaaaaaaa-0000-0000-0000-000000000001', 'X', 4, 2, 3, 2, -2, 1, 5, 60, 72)$$, '42501', 'permission denied for function update_season', 'sin sesión no se cambia nada');

-- Cerrar y reabrir
reset role;
delete from public.seasons;
insert into public.seasons (id, group_id, name) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'De A'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'De B');
select pg_temp.login('c');
select throws_ok($$select public.close_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'P0001', 'not_admin', 'un miembro no la cierra');
reset role;
select pg_temp.login('a');
select throws_ok($$select public.close_season('bbbbbbbb-0000-0000-0000-000000000001')$$, 'P0001', 'not_admin', 'un admin no cierra la de otro grupo');
select lives_ok($$select public.close_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'un admin la cierra');
select results_eq($$select closed_at is not null from public.seasons where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, $$values (true)$$, 'y queda la fecha');
select throws_ok($$select public.close_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'P0001', 'season_closed', 'no se cierra dos veces');
reset role;
select pg_temp.login('c');
select throws_ok($$select public.reopen_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'P0001', 'not_admin', 'un miembro no la reabre');
reset role;
select pg_temp.login('a');
select lives_ok($$select public.reopen_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'un admin reabre la última');
select results_eq($$select closed_at from public.seasons where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, $$values (null::timestamptz)$$, 'y vuelve a estar abierta');
select lives_ok($$select public.reopen_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'reabrir una abierta no hace nada');
select throws_ok($$select public.reopen_season('bbbbbbbb-0000-0000-0000-000000000001')$$, 'P0001', 'not_admin', 'un admin no reabre la de otro grupo');
select public.close_season('aaaaaaaa-0000-0000-0000-000000000001');
reset role;
insert into public.seasons (id, group_id, name) values ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'Nueva');
select pg_temp.login('a');
select throws_ok($$select public.reopen_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'P0001', 'season_not_last', 'con otra abierta no se reabre');
select lives_ok($$select public.close_season('aaaaaaaa-0000-0000-0000-000000000002')$$, 'se cierra la nueva');
select throws_ok($$select public.reopen_season('aaaaaaaa-0000-0000-0000-000000000001')$$, 'P0001', 'season_not_last', 'solo se reabre la última');
select lives_ok($$select public.reopen_season('aaaaaaaa-0000-0000-0000-000000000002')$$, 'que es la nueva');
reset role;
select pg_temp.anonymous();
select throws_ok($$select public.close_season('aaaaaaaa-0000-0000-0000-000000000002')$$, '42501', 'permission denied for function close_season', 'sin sesión no se cierra');
select throws_ok($$select public.reopen_season('aaaaaaaa-0000-0000-0000-000000000002')$$, '42501', 'permission denied for function reopen_season', 'sin sesión no se reabre');

reset role;
select * from finish();
rollback;
