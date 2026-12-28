begin;
\ir util/fixtures.psql
select plan(30);
-- Fichas: ...a Ana (admin de A), ...b Beto, ...c Carla. En B: ...d Diego (admin), ...c Carla

-- Un miembro que no es admin no puede nada
select pg_temp.login('b');
select throws_ok($$select public.rename_group('aaaaaaaa-0000-0000-0000-000000000000', 'X')$$, 'P0001', 'not_admin', 'un miembro no cambia el nombre');
select throws_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000b', true)$$, 'P0001', 'not_admin', 'un miembro no se hace admin');
select throws_ok($$select public.remove_member('aaaaaaaa-0000-0000-0000-00000000000c')$$, 'P0001', 'not_admin', 'un miembro no expulsa');
select throws_ok($$select public.readmit_member('aaaaaaaa-0000-0000-0000-00000000000c')$$, 'P0001', 'not_admin', 'un miembro no readmite');

-- El admin de A no toca B, y no distingue una ficha ajena de una inventada
reset role;
select pg_temp.login('a');
select throws_ok($$select public.rename_group('bbbbbbbb-0000-0000-0000-000000000000', 'X')$$, 'P0001', 'not_admin', 'no cambia el nombre de otro grupo');
select throws_ok($$select public.set_group_admin('bbbbbbbb-0000-0000-0000-00000000000c', true)$$, 'P0001', 'not_admin', 'no nombra admins en otro grupo');
select throws_ok($$select public.remove_member('bbbbbbbb-0000-0000-0000-00000000000c')$$, 'P0001', 'not_admin', 'no expulsa de otro grupo');
select throws_ok($$select public.remove_member('cccccccc-0000-0000-0000-000000000000')$$, 'P0001', 'not_admin', 'una ficha inventada da la misma respuesta');

-- Nombre
select lives_ok($$select public.rename_group('aaaaaaaa-0000-0000-0000-000000000000', '  Los   lunes ')$$, 'el admin cambia el nombre');
select results_eq('select name from public.groups', $$values ('Los lunes')$$, 'y queda limpio');
select throws_ok($$select public.rename_group('aaaaaaaa-0000-0000-0000-000000000000', ' ')$$, 'P0001', 'name_invalid', 'no se queda sin nombre');

-- Admins
select throws_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000a', false)$$, 'P0001', 'last_admin', 'el único admin no puede dejar de serlo');
select lives_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000b', true)$$, 'nombra admin a Beto');
select lives_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000b', true)$$, 'repetirlo no falla');
select results_eq('select count(*)::int from public.group_admins', $$values (2)$$, 'hay dos admins');
select lives_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000a', false)$$, 'con otro admin, ya puede dejarlo');
select throws_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000a', true)$$, 'P0001', 'not_admin', 'y deja de tener permisos al momento');

-- Expulsar y readmitir
reset role;
select pg_temp.login('b');
select throws_ok($$select public.remove_member('aaaaaaaa-0000-0000-0000-00000000000b')$$, 'P0001', 'cannot_remove_self', 'nadie se expulsa a sí mismo');
select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000a', true);
select lives_ok($$select public.remove_member('aaaaaaaa-0000-0000-0000-00000000000a')$$, 'expulsa a Ana, que era admin');
select results_eq('select user_id = auth.uid() from public.group_admins', $$values (true)$$, 'Ana deja de ser admin');
select results_eq($$select is_active from public.players where display_name = 'Ana'$$, $$values (false)$$, 'su ficha sigue, de baja');
select throws_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000a', true)$$, 'P0001', 'not_a_member', 'no se nombra admin a quien está de baja');

reset role;
select pg_temp.login('a');
select is_empty('select * from public.groups', 'Ana deja de ver el grupo');

reset role;
select pg_temp.login('b');
select lives_ok($$select public.readmit_member('aaaaaaaa-0000-0000-0000-00000000000a')$$, 'Beto la readmite');
select results_eq('select count(*)::int from public.group_admins', $$values (1)$$, 'vuelve como miembro, no como admin');
select public.remove_member('aaaaaaaa-0000-0000-0000-00000000000a');
reset role;
insert into public.players (group_id, display_name) values ('aaaaaaaa-0000-0000-0000-000000000000', 'ana');
select pg_temp.login('b');
select throws_ok($$select public.readmit_member('aaaaaaaa-0000-0000-0000-00000000000a')$$, 'P0001', 'name_taken', 'si su nombre está cogido, se avisa');

-- Sin sesión
reset role;
select pg_temp.anonymous();
select throws_ok($$select public.rename_group('aaaaaaaa-0000-0000-0000-000000000000', 'X')$$, '42501', null, 'sin sesión no se cambia el nombre');
select throws_ok($$select public.set_group_admin('aaaaaaaa-0000-0000-0000-00000000000b', true)$$, '42501', null, 'sin sesión no se nombran admins');
select throws_ok($$select public.remove_member('aaaaaaaa-0000-0000-0000-00000000000b')$$, '42501', null, 'sin sesión no se expulsa');
select throws_ok($$select public.readmit_member('aaaaaaaa-0000-0000-0000-00000000000b')$$, '42501', null, 'sin sesión no se readmite');

reset role;
select * from finish();
rollback;
