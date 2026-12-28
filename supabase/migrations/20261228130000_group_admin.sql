create function public.rename_group(target_group uuid, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(target_group);
  update public.groups set name = private.clean_name(new_name, 40) where id = target_group;
end $$;

-- Devuelve la ficha si quien llama es admin de su grupo. Bloquea el grupo antes de comprobarlo: si
-- dos admins se quitan el cargo a la vez, el segundo espera y ve el resultado del primero.
-- Una ficha inventada da la misma respuesta que una ajena.
create function private.player_to_manage(target_player uuid) returns public.players
language plpgsql set search_path = '' as $$
declare
  player public.players;
begin
  perform 1 from public.groups g
  where g.id = (select p.group_id from public.players p where p.id = target_player)
  for update;
  select * into player from public.players where id = target_player;
  perform private.require_admin(player.group_id);
  return player;
end $$;

create function public.set_group_admin(target_player uuid, make_admin boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  player public.players := private.player_to_manage(target_player);
begin
  if make_admin then
    if player.user_id is null or not player.is_active then
      raise exception 'not_a_member';
    end if;
    insert into public.group_admins (group_id, user_id) values (player.group_id, player.user_id)
    on conflict do nothing;
    return;
  end if;

  delete from public.group_admins where group_id = player.group_id and user_id = player.user_id;
  if not exists (select 1 from public.group_admins where group_id = player.group_id) then
    raise exception 'last_admin';
  end if;
end $$;

-- Da de baja la ficha en lugar de borrarla, para no romper el historial
create function public.remove_member(target_player uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  player public.players := private.player_to_manage(target_player);
begin
  -- Quien expulsa es admin y se queda: así siempre hay alguno
  if player.user_id = auth.uid() then
    raise exception 'cannot_remove_self';
  end if;
  delete from public.group_admins where group_id = player.group_id and user_id = player.user_id;
  update public.players set is_active = false where id = target_player;
end $$;

create function public.readmit_member(target_player uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.player_to_manage(target_player);
  update public.players set is_active = true where id = target_player;
exception when unique_violation then
  raise exception 'name_taken';
end $$;

grant execute on function
  public.rename_group(uuid, text),
  public.set_group_admin(uuid, boolean),
  public.remove_member(uuid),
  public.readmit_member(uuid)
to authenticated;
