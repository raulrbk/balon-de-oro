-- Grupos, admins, fichas básicas y enlaces de invitación. Ver spec/data-model.md

-- Nada se publica solo: lo nuevo no se puede usar desde la API hasta darle permiso a propósito
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres revoke execute on functions from public;

-- Funciones internas. La API solo publica `public`, así que desde fuera no se pueden llamar
create schema private;
grant usage on schema private to authenticated;

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 40),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Aparte de `players` a propósito: nadie puede hacerse admin editando su propia ficha
create table public.group_admins (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (group_id, user_id)
);
create index group_admins_user_id on public.group_admins (user_id);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  -- null = ficha sin cuenta. Borrar la cuenta conserva la ficha y su historial
  user_id uuid references auth.users (id) on delete set null,
  display_name text not null
    check (display_name = btrim(display_name) and char_length(display_name) between 1 and 30),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (group_id, user_id)
);
create index players_user_id on public.players (user_id);
-- Con dos "Dani" nadie sabría a quién votar
create unique index players_active_name on public.players (group_id, lower(display_name))
  where is_active;

-- Un solo enlace vivo por grupo: renovar sustituye la fila y anular la borra
create table public.group_invites (
  group_id uuid primary key references public.groups (id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- `security definer`: leen las tablas sin pasar por sus reglas, que a su vez las llaman a ellas
create function private.is_group_member(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.players
    where group_id = target_group and user_id = (select auth.uid()) and is_active
  );
$$;

create function private.is_group_admin(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_admins
    where group_id = target_group and user_id = (select auth.uid())
  );
$$;

grant execute on function private.is_group_member(uuid) to authenticated;
grant execute on function private.is_group_admin(uuid) to authenticated;

alter table public.groups enable row level security;
alter table public.group_admins enable row level security;
alter table public.players enable row level security;
alter table public.group_invites enable row level security;

-- Solo lectura. Las escrituras pasan por funciones que comprueban quién llama
grant select on public.groups, public.group_admins, public.players, public.group_invites
  to authenticated;

create policy "Los miembros ven su grupo" on public.groups
  for select to authenticated using (private.is_group_member(id));
create policy "Los miembros ven quién es admin" on public.group_admins
  for select to authenticated using (private.is_group_member(group_id));
create policy "Los miembros ven la plantilla" on public.players
  for select to authenticated using (private.is_group_member(group_id));
create policy "Los admins ven el enlace" on public.group_invites
  for select to authenticated using (private.is_group_admin(group_id));
