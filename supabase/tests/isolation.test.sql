begin;
\ir util/fixtures.psql
select plan(25);

-- Miembro de A: solo A
select pg_temp.login('b');
select results_eq('select name from public.groups', $$values ('Grupo A')$$, 'miembro de A ve su grupo y ninguno más');
select results_eq('select display_name from public.players order by 1', $$values ('Ana'), ('Beto'), ('Carla')$$, 'miembro de A ve solo la plantilla de A');
select results_eq('select count(*)::int from public.group_admins', $$values (1)$$, 'miembro de A ve solo los admins de A');
select is_empty('select * from public.group_invites', 'un miembro que no es admin no ve el enlace');
select is_empty($$select * from public.players where group_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, 'pedir B a propósito no devuelve nada');

-- Admin de A: el enlace de A, y nada de B
reset role;
select pg_temp.login('a');
select results_eq('select token from public.group_invites', $$values ('token-a')$$, 'el admin de A ve solo su enlace');
select results_eq('select name from public.groups', $$values ('Grupo A')$$, 'el admin de A no ve B');

-- Miembro de A y de B: los dos, separados
reset role;
select pg_temp.login('c');
select results_eq('select name from public.groups order by 1', $$values ('Grupo A'), ('Grupo B')$$, 'quien está en los dos ve los dos');
select results_eq($$select display_name from public.players where group_id = 'bbbbbbbb-0000-0000-0000-000000000000' order by 1$$, $$values ('Carla'), ('Diego')$$, 'cada plantilla por separado');
select is_empty('select * from public.group_invites', 'estar en dos grupos no da acceso a los enlaces');

-- Con sesión y sin grupo: nada
reset role;
select pg_temp.login('e');
select is_empty('select * from public.groups', 'sin grupo no se ve ningún grupo');
select is_empty('select * from public.players', 'sin grupo no se ve a nadie');
select is_empty('select * from public.group_admins', 'sin grupo no se ven admins');
select is_empty('select * from public.group_invites', 'sin grupo no se ven enlaces');

-- Expulsado: deja de ver el grupo
reset role;
update public.players set is_active = false where display_name = 'Beto';
select pg_temp.login('b');
select is_empty('select * from public.groups', 'una persona de baja deja de ver el grupo');
select is_empty('select * from public.players', 'una persona de baja deja de ver la plantilla');

-- Nadie escribe directamente, ni siquiera el admin en su grupo
reset role;
select pg_temp.login('a');
select throws_ok($$insert into public.groups (name) values ('X')$$, '42501', null, 'no se insertan grupos a mano');
select throws_ok($$update public.groups set name = 'X'$$, '42501', null, 'no se cambian grupos a mano');
select throws_ok($$insert into public.group_admins values ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a')$$, '42501', null, 'nadie se hace admin de otro grupo');
select throws_ok($$update public.players set group_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, '42501', null, 'nadie se mueve a otro grupo');
select throws_ok('delete from public.players', '42501', null, 'no se borran fichas');
select throws_ok('delete from public.group_invites', '42501', null, 'no se borran enlaces a mano');

-- Sin sesión: ni leer
reset role;
select pg_temp.anonymous();
select throws_ok('select * from public.groups', '42501', null, 'sin sesión no se leen grupos');
select throws_ok('select * from public.players', '42501', null, 'sin sesión no se leen fichas');
select throws_ok('select * from public.group_invites', '42501', null, 'sin sesión no se leen enlaces');

reset role;
select * from finish();
rollback;
