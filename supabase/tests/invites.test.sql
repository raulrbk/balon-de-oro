begin;
\ir util/fixtures.psql
select plan(31);
\set A '''aaaaaaaa-0000-0000-0000-000000000000'''
\set B '''bbbbbbbb-0000-0000-0000-000000000000'''

-- Crear, renovar y anular: solo admins
select pg_temp.login('a');
select lives_ok($$select public.renew_invite('aaaaaaaa-0000-0000-0000-000000000000')$$, 'el admin renueva el enlace');
select results_eq('select count(*)::int from public.group_invites', $$values (1)$$, 'sigue habiendo un solo enlace');
select results_eq($$select token <> 'token-a' and token ~ '^[0-9a-f]{32}$' from public.group_invites$$, $$values (true)$$, 'el nuevo tiene 128 bits al azar');
select results_eq($$select expires_at = now() + interval '7 days', created_by = auth.uid() from public.group_invites$$, $$values (true, true)$$, 'caduca a los 7 días');
select throws_ok($$select public.preview_invite('token-a')$$, 'P0001', 'invite_invalid', 'el enlace anterior deja de servir');
select throws_ok($$select public.renew_invite('bbbbbbbb-0000-0000-0000-000000000000')$$, 'P0001', 'not_admin', 'no puede renovar el de otro grupo');
select throws_ok($$select public.revoke_invite('bbbbbbbb-0000-0000-0000-000000000000')$$, 'P0001', 'not_admin', 'no puede anular el de otro grupo');
select lives_ok($$select public.revoke_invite('aaaaaaaa-0000-0000-0000-000000000000')$$, 'el admin anula el enlace');
select is_empty('select * from public.group_invites', 'anulado, no queda ninguno');

reset role;
select pg_temp.login('b');
select throws_ok($$select public.renew_invite('aaaaaaaa-0000-0000-0000-000000000000')$$, 'P0001', 'not_admin', 'un miembro no renueva');
select throws_ok($$select public.revoke_invite('aaaaaaaa-0000-0000-0000-000000000000')$$, 'P0001', 'not_admin', 'un miembro no anula');

-- Ver a dónde lleva
reset role;
insert into public.group_invites (group_id, token, expires_at) values (:A, 'vivo', now() + interval '1 hour');
select pg_temp.login('e');
select results_eq($$select group_name, status, group_id from public.preview_invite('vivo')$$, $$values ('Grupo A', 'invited', null::uuid)$$, 'quien no está ve solo el nombre');
select throws_ok($$select public.preview_invite('inventado')$$, 'P0001', 'invite_invalid', 'uno inventado no sirve');
select throws_ok($$select public.preview_invite(null)$$, 'P0001', 'invite_invalid', 'uno vacío tampoco');

-- Unirse
select results_eq($$select public.join_group('vivo', '  Eva ')$$, $$values ('aaaaaaaa-0000-0000-0000-000000000000'::uuid)$$, 'se une y recibe el grupo');
select results_eq($$select display_name, is_active from public.players where user_id = auth.uid()$$, $$values ('Eva', true)$$, 'queda su ficha');
select is_empty($$select 1 from public.group_admins where user_id = auth.uid()$$, 'entra como miembro, no como admin');
select results_eq($$select status, group_id from public.preview_invite('vivo')$$, $$values ('member', 'aaaaaaaa-0000-0000-0000-000000000000'::uuid)$$, 'ahora el enlace dice que ya está dentro');
select results_eq($$select public.join_group('vivo', 'Otra')$$, $$values ('aaaaaaaa-0000-0000-0000-000000000000'::uuid)$$, 'repetirlo no falla');
select results_eq($$select display_name from public.players where user_id = auth.uid()$$, $$values ('Eva')$$, 'ni duplica ni cambia la ficha');

reset role;
select pg_temp.login('d');
select throws_ok($$select public.join_group('vivo', 'ANA')$$, 'P0001', 'name_taken', 'no se repite un nombre, ni cambiando mayúsculas');
select throws_ok($$select public.join_group('vivo', ' ')$$, 'P0001', 'name_invalid', 'sin nombre no se entra');
select throws_ok($$select public.join_group('inventado', 'Diego')$$, 'P0001', 'invite_invalid', 'con un enlace inventado no se entra');

-- Expulsado
reset role;
update public.players set is_active = false where group_id = :A and display_name = 'Beto';
select pg_temp.login('b');
select results_eq($$select status, group_id from public.preview_invite('vivo')$$, $$values ('removed', null::uuid)$$, 'a quien se expulsó se le dice');
select throws_ok($$select public.join_group('vivo', 'Beto')$$, 'P0001', 'removed', 'y no puede volver con el enlace');

-- Caducado
reset role;
update public.group_invites set expires_at = now() where token = 'vivo';
select pg_temp.login('d');
select throws_ok($$select public.preview_invite('vivo')$$, 'P0001', 'invite_invalid', 'caducado da la misma respuesta que inventado');
select throws_ok($$select public.join_group('vivo', 'Diego')$$, 'P0001', 'invite_invalid', 'caducado no deja entrar');

-- Sin sesión
reset role;
select pg_temp.anonymous();
select throws_ok($$select public.preview_invite('vivo')$$, '42501', null, 'sin sesión no se mira un enlace');
select throws_ok($$select public.join_group('vivo', 'X')$$, '42501', null, 'sin sesión no se entra');
select throws_ok($$select public.renew_invite('aaaaaaaa-0000-0000-0000-000000000000')$$, '42501', null, 'sin sesión no se renueva');
select throws_ok($$select public.revoke_invite('aaaaaaaa-0000-0000-0000-000000000000')$$, '42501', null, 'sin sesión no se anula');

reset role;
select * from finish();
rollback;
