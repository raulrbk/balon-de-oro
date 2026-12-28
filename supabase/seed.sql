-- Datos de prueba para la base de datos local. Nunca datos reales.
-- Se entra con código: escribe uno de estos emails y léelo en http://localhost:54324
--   ana@example.com    admin de "Los del jueves"
--   beto@example.com   miembro de "Los del jueves"
--   carla@example.com  miembro de "Los del jueves" y admin de "Cracks del barrio"
insert into auth.users (
  instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new
)
select '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated', email,
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('11111111-1111-4111-8111-111111111111', 'ana@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'beto@example.com'),
  ('33333333-3333-4333-8333-333333333333', 'carla@example.com')
) as people (id, email);

insert into auth.identities (id, user_id, provider, provider_id, identity_data, created_at, updated_at)
select gen_random_uuid(), id, 'email', id::text,
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now()
from auth.users where email like '%@example.com';

insert into public.groups (id, name, created_by) values
  ('a1111111-1111-4111-8111-111111111111', 'Los del jueves', '11111111-1111-4111-8111-111111111111'),
  ('b2222222-2222-4222-8222-222222222222', 'Cracks del barrio', '33333333-3333-4333-8333-333333333333');

insert into public.group_admins (group_id, user_id) values
  ('a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'),
  ('b2222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333');

insert into public.players (group_id, user_id, display_name) values
  ('a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'Ana'),
  ('a1111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'Beto'),
  ('a1111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Carla'),
  ('b2222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333', 'Carla');
