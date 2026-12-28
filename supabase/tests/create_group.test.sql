begin;
\ir util/fixtures.psql
select plan(14);

select pg_temp.login('e');
select lives_ok($$select public.create_group('  Los   del jueves ', ' Eva ')$$, 'cualquiera con sesión crea un grupo');
select results_eq('select name from public.groups', $$values ('Los del jueves')$$, 'el nombre se guarda sin espacios de más');
select results_eq('select display_name, user_id = auth.uid(), is_active from public.players', $$values ('Eva', true, true)$$, 'quien lo crea tiene su ficha');
select results_eq('select user_id = auth.uid() from public.group_admins', $$values (true)$$, 'quien lo crea es admin');
select results_eq('select created_by = auth.uid() from public.groups', $$values (true)$$, 'queda anotado quién lo creó');

select throws_ok($$select public.create_group('   ', 'Eva')$$, 'P0001', 'name_invalid', 'sin nombre de grupo no se crea');
select throws_ok($$select public.create_group(null, 'Eva')$$, 'P0001', 'name_invalid', 'con un nombre nulo tampoco');
select throws_ok($$select public.create_group(repeat('x', 41), 'Eva')$$, 'P0001', 'name_invalid', 'un nombre de grupo muy largo se rechaza');
select throws_ok($$select public.create_group('Otro', '')$$, 'P0001', 'name_invalid', 'sin tu nombre no se crea');
select results_eq('select count(*)::int from public.groups', $$values (1)$$, 'un intento fallido no deja nada a medias');

select public.create_group('Grupo ' || n, 'Eva') from generate_series(2, 5) n;
select results_eq('select count(*)::int from public.groups', $$values (5)$$, 'se pueden crear hasta 5');
select throws_ok($$select public.create_group('Sexto', 'Eva')$$, 'P0001', 'too_many_groups', 'el sexto se rechaza');

reset role;
select pg_temp.login('b');
select lives_ok($$select public.create_group('Mío', 'Beto')$$, 'el límite es por cuenta');

reset role;
select pg_temp.anonymous();
select throws_ok($$select public.create_group('X', 'Y')$$, '42501', null, 'sin sesión no se crean grupos');

reset role;
select * from finish();
rollback;
