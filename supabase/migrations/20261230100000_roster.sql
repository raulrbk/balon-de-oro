-- Foto, posición y enlace personal para dar su ficha a un invitado. Ver spec/data-model.md
alter table public.players
  add column preferred_position text check (preferred_position in ('GK', 'DEF', 'MID', 'FWD')),
  -- La ruta en el almacén, no una dirección: las fotos son privadas
  add column photo_path text unique;

-- Un enlace vivo por ficha. Se borra al usarlo
create table public.player_invites (
  player_id uuid primary key references public.players (id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create function private.is_admin_of_player(target_player uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.players p
    where p.id = target_player and private.is_group_admin(p.group_id)
  );
$$;
grant execute on function private.is_admin_of_player(uuid) to authenticated;

alter table public.player_invites enable row level security;
grant select on public.player_invites to authenticated;
create policy "Los admins ven el enlace personal" on public.player_invites
  for select to authenticated using (private.is_admin_of_player(player_id));

-- Almacén privado. Cada foto va en <grupo>/<ficha>/<nombre al azar>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 512000, array['image/webp', 'image/png', 'image/jpeg']);

-- La ficha a la que pertenece una ruta, o nada si la ruta no tiene esa forma exacta.
-- Compara textos: convertir a uuid una ruta inventada daría un error en lugar de un "no"
create function private.player_of_photo(photo text) returns setof public.players
language sql stable security definer set search_path = '' as $$
  select p.* from public.players p
  where array_length(string_to_array(photo, '/'), 1) = 3
    and p.group_id::text = split_part(photo, '/', 1)
    and p.id::text = split_part(photo, '/', 2);
$$;

create function private.can_see_photo(photo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.player_of_photo(photo) p where private.is_group_member(p.group_id)
  );
$$;

-- La cara de alguien con cuenta solo la pone esa persona. La de un invitado, un admin
create function private.can_add_photo(photo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.player_of_photo(photo) p
    where p.is_active
      and (p.user_id = (select auth.uid())
        or (p.user_id is null and private.is_group_admin(p.group_id)))
  );
$$;

create function private.can_remove_photo(photo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.player_of_photo(photo) p
    where private.is_group_admin(p.group_id) or (p.is_active and p.user_id = (select auth.uid()))
  )
  -- Restos de una ficha que ya no existe: los puede limpiar cualquiera del grupo
  or exists (
    select 1 from public.groups g
    where array_length(string_to_array(photo, '/'), 1) = 3
      and g.id::text = split_part(photo, '/', 1)
      and private.is_group_member(g.id)
      and not exists (select 1 from public.players p where p.id::text = split_part(photo, '/', 2))
  );
$$;

grant execute on function
  private.can_see_photo(text),
  private.can_add_photo(text),
  private.can_remove_photo(text)
to authenticated;

-- Sin regla de `update`: una foto no se sobrescribe, se sube otra
create policy "Ver las fotos de tu grupo" on storage.objects
  for select to authenticated using (bucket_id = 'fotos' and private.can_see_photo(name));
create policy "Subir la foto de una ficha" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and private.can_add_photo(name));
create policy "Quitar la foto de una ficha" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and private.can_remove_photo(name));
