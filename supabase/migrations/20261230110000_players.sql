-- Devuelve la ficha si quien llama es su dueño o un admin del grupo
create function private.player_to_edit(target_player uuid) returns public.players
language plpgsql stable set search_path = '' as $$
declare
  player public.players;
begin
  select * into player from public.players where id = target_player;
  if player.is_active and player.user_id = auth.uid() then
    return player;
  end if;
  perform private.require_admin(player.group_id);
  return player;
end $$;

create function private.require_position(raw text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if raw is not null and raw not in ('GK', 'DEF', 'MID', 'FWD') then
    raise exception 'position_invalid';
  end if;
  return raw;
end $$;

-- Solo nombre y posición: el grupo y la cuenta de una ficha no se cambian desde aquí
create function public.update_player(target_player uuid, new_name text, new_position text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.player_to_edit(target_player);
  update public.players
  set display_name = private.clean_name(new_name, 30),
      preferred_position = private.require_position(new_position)
  where id = target_player;
exception when unique_violation then
  raise exception 'name_taken';
end $$;

create function public.add_guest(target_group uuid, member_name text, member_position text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_player uuid;
begin
  perform private.require_admin(target_group);
  insert into public.players (group_id, display_name, preferred_position)
  values (target_group, private.clean_name(member_name, 30), private.require_position(member_position))
  returning id into new_player;
  return new_player;
exception when unique_violation then
  raise exception 'name_taken';
end $$;

-- Las dos devuelven la ruta de la foto anterior, para que la app la borre del almacén
create function public.set_player_photo(target_player uuid, photo text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  previous text;
begin
  if split_part(photo, '/', 2) is distinct from target_player::text
    or not private.can_add_photo(photo)
    or not exists (select 1 from storage.objects where bucket_id = 'fotos' and name = photo)
  then
    raise exception 'photo_invalid';
  end if;
  select photo_path into previous from public.players where id = target_player for update;
  update public.players set photo_path = photo where id = target_player;
  return nullif(previous, photo);
end $$;

create function public.clear_player_photo(target_player uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  previous text;
begin
  perform private.player_to_edit(target_player);
  select photo_path into previous from public.players where id = target_player for update;
  update public.players set photo_path = null where id = target_player;
  return previous;
end $$;

grant execute on function
  public.update_player(uuid, text, text),
  public.add_guest(uuid, text, text),
  public.set_player_photo(uuid, text),
  public.clear_player_photo(uuid)
to authenticated;
