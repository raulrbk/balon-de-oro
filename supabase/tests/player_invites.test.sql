begin;
\ir util/fixtures.psql
select plan(31);
insert into public.players (id, group_id, display_name, preferred_position) values
  ('aaaaaaaa-0000-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-000000000000', 'Rubén', 'GK'),
  ('aaaaaaaa-0000-0000-0000-0000000000f2', 'aaaaaaaa-0000-0000-0000-000000000000', 'Santi', null);

-- Crear el enlace: solo admins, y solo para fichas activas sin cuenta
select pg_temp.login('b');
select throws_ok($$select public.renew_player_invite('aaaaaaaa-0000-0000-0000-0000000000f1')$$, 'P0001', 'not_admin', 'un miembro no crea enlaces personales');
reset role;
select pg_temp.login('d');
select throws_ok($$select public.renew_player_invite('aaaaaaaa-0000-0000-0000-0000000000f1')$$, 'P0001', 'not_admin', 'un admin de otro grupo tampoco');
reset role;
select pg_temp.login('a');
select throws_ok($$select public.renew_player_invite('aaaaaaaa-0000-0000-0000-00000000000b')$$, 'P0001', 'not_a_guest', 'una ficha con cuenta no se puede dar a otro');
select results_eq($$select public.renew_player_invite('aaaaaaaa-0000-0000-0000-0000000000f1') ~ '^[0-9a-f]{32}$'$$, $$values (true)$$, 'el admin crea el enlace');
select lives_ok($$select public.renew_player_invite('aaaaaaaa-0000-0000-0000-0000000000f1')$$, 'puede cambiarlo por otro');
select results_eq($$select count(*)::int from public.player_invites$$, $$values (1)$$, 'solo hay uno vivo por ficha');
select results_eq($$select expires_at = now() + interval '7 days' from public.player_invites$$, $$values (true)$$, 'caduca a los 7 días');

reset role;
update public.player_invites set token = 'ruben' where player_id = 'aaaaaaaa-0000-0000-0000-0000000000f1';
insert into public.player_invites (player_id, token, expires_at) values ('aaaaaaaa-0000-0000-0000-0000000000f2', 'santi', now() + interval '1 day');

-- Mirarlo
select pg_temp.login('e');
select results_eq($$select * from public.preview_player_invite('ruben')$$, $$values ('Grupo A', 'Rubén', 'GK', false, null::text)$$, 'quien tiene el enlace ve de quién es la ficha');
select throws_ok($$select * from public.preview_player_invite('inventado')$$, 'P0001', 'invite_invalid', 'uno inventado no sirve');

-- Quedarse con la ficha
select results_eq($$select public.claim_player('ruben')$$, $$values ('aaaaaaaa-0000-0000-0000-000000000000'::uuid)$$, 'se queda con la ficha y recibe el grupo');
select results_eq($$select id, display_name, preferred_position from public.players where user_id = auth.uid()$$, $$values ('aaaaaaaa-0000-0000-0000-0000000000f1'::uuid, 'Rubén', 'GK')$$, 'es la misma ficha, con sus datos');
select throws_ok($$select public.claim_player('ruben')$$, 'P0001', 'invite_invalid', 'el enlace se gasta');
select is_empty($$select 1 from public.group_admins where user_id = auth.uid()$$, 'entra como miembro');

-- Quien ya tenía otra ficha la cambia por esta
reset role;
insert into storage.objects (bucket_id, name) values ('fotos', 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp');
update public.players set photo_path = 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp' where id = 'aaaaaaaa-0000-0000-0000-00000000000b';
select pg_temp.login('b');
select results_eq($$select replaces, own_photo from public.preview_player_invite('santi')$$, $$values (true, 'aaaaaaaa-0000-0000-0000-000000000000/aaaaaaaa-0000-0000-0000-00000000000b/1.webp')$$, 'avisa de la foto que se perderá, para borrarla antes');
select lives_ok($$select public.claim_player('santi')$$, 'Beto se queda con la ficha de Santi');
select results_eq($$select id from public.players where user_id = auth.uid() and group_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, $$values ('aaaaaaaa-0000-0000-0000-0000000000f2'::uuid)$$, 'y tiene solo una');
select is_empty($$select 1 from public.players where id = 'aaaaaaaa-0000-0000-0000-00000000000b'$$, 'la anterior desaparece');

-- Expulsado: el enlace personal no salta la expulsión
reset role;
insert into public.players (id, group_id, display_name) values ('aaaaaaaa-0000-0000-0000-0000000000f3', 'aaaaaaaa-0000-0000-0000-000000000000', 'Tomás');
insert into public.player_invites (player_id, token, expires_at) values ('aaaaaaaa-0000-0000-0000-0000000000f3', 'tomas', now() + interval '1 day');
update public.players set is_active = false where id = 'aaaaaaaa-0000-0000-0000-00000000000c';
select pg_temp.login('c');
select throws_ok($$select public.claim_player('tomas')$$, 'P0001', 'removed', 'a quien se expulsó lo readmite un admin');

-- De baja, caducado y dada a otro
reset role;
update public.players set is_active = false where id = 'aaaaaaaa-0000-0000-0000-0000000000f3';
select pg_temp.login('d');
select throws_ok($$select public.claim_player('tomas')$$, 'P0001', 'invite_invalid', 'una ficha de baja no se puede coger');
select throws_ok($$select * from public.preview_player_invite('tomas')$$, 'P0001', 'invite_invalid', 'ni mirar');
reset role;
update public.players set is_active = true where id = 'aaaaaaaa-0000-0000-0000-0000000000f3';
update public.player_invites set expires_at = now() where token = 'tomas';
select pg_temp.login('d');
select throws_ok($$select public.claim_player('tomas')$$, 'P0001', 'invite_invalid', 'un enlace caducado no sirve');
reset role;
update public.player_invites set expires_at = now() + interval '1 day' where token = 'tomas';
update public.players set user_id = '00000000-0000-0000-0000-00000000000d' where id = 'aaaaaaaa-0000-0000-0000-0000000000f3';
select pg_temp.login('e');
select throws_ok($$select public.claim_player('tomas')$$, 'P0001', 'invite_invalid', 'una ficha que ya tiene dueño no se puede coger');
select results_eq($$select user_id = auth.uid() from public.players where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'$$, $$values (true)$$, 'y no pierde la suya al intentarlo');

-- Un admin conserva su cargo al cambiar de ficha
reset role;
insert into public.players (id, group_id, display_name) values ('aaaaaaaa-0000-0000-0000-0000000000f4', 'aaaaaaaa-0000-0000-0000-000000000000', 'Ana de antes');
insert into public.player_invites (player_id, token, expires_at) values ('aaaaaaaa-0000-0000-0000-0000000000f4', 'ana', now() + interval '1 day');
select pg_temp.login('a');
select lives_ok($$select public.claim_player('ana')$$, 'un admin también puede recuperar una ficha');
select results_eq($$select private.is_group_admin('aaaaaaaa-0000-0000-0000-000000000000')$$, $$values (true)$$, 'y sigue siendo admin');

-- Sin sesión
reset role;
select pg_temp.anonymous();
select throws_ok($$select public.renew_player_invite('aaaaaaaa-0000-0000-0000-0000000000f1')$$, '42501', 'permission denied for function renew_player_invite', 'sin sesión no se crea');
select throws_ok($$select * from public.preview_player_invite('x')$$, '42501', 'permission denied for function preview_player_invite', 'sin sesión no se mira');
select throws_ok($$select public.claim_player('x')$$, '42501', 'permission denied for function claim_player', 'sin sesión no se coge');
select throws_ok('select * from public.player_invites', '42501', null, 'sin sesión no se leen los enlaces');

reset role;
select results_eq($$select count(*)::int from public.players where group_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values (2)$$, 'el otro grupo sigue igual');
select is_empty($$select user_id from public.players where user_id is not null group by group_id, user_id having count(*) > 1$$, 'nadie tiene dos fichas en un grupo');
select * from finish();
rollback;
