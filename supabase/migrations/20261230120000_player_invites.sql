-- Crea el enlace personal de un invitado, o sustituye al que hubiera
create function public.renew_player_invite(target_player uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  player public.players := private.player_to_manage(target_player);
  new_token text := encode(extensions.gen_random_bytes(16), 'hex');
begin
  if player.user_id is not null or not player.is_active then
    raise exception 'not_a_guest';
  end if;
  insert into public.player_invites (player_id, token, expires_at, created_by)
  values (target_player, new_token, now() + interval '7 days', auth.uid())
  on conflict (player_id) do update
    set token = excluded.token, expires_at = excluded.expires_at,
        created_by = excluded.created_by, created_at = now();
  return new_token;
end $$;

-- La ficha que da un enlace. Se bloquea: si dos personas lo tocan a la vez, solo una se la queda.
-- Inventado, caducado, gastado, de baja o ya con dueño: siempre la misma respuesta
create function private.guest_for_invite(invite_token text) returns public.players
language plpgsql set search_path = '' as $$
declare
  guest public.players;
begin
  select p.* into guest
  from public.player_invites i
  join public.players p on p.id = i.player_id
  where i.token = invite_token and i.expires_at > now() and p.is_active and p.user_id is null
  for update;
  if guest.id is null then
    raise exception 'invite_invalid';
  end if;
  return guest;
end $$;

-- `replaces`: ya tienes otra ficha en ese grupo, y se cambiaría por esta.
-- `own_photo`: su foto, para que la app la borre después
create function public.preview_player_invite(invite_token text)
returns table (group_name text, player_name text, player_position text, replaces boolean, own_photo text)
language plpgsql security definer set search_path = '' as $$
declare
  guest public.players := private.guest_for_invite(invite_token);
begin
  return query
    select g.name, guest.display_name, guest.preferred_position, p.id is not null, p.photo_path
    from public.groups g
    left join public.players p on p.group_id = g.id and p.user_id = auth.uid()
    where g.id = guest.group_id;
end $$;

create function public.claim_player(invite_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  guest public.players := private.guest_for_invite(invite_token);
  mine public.players;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;

  select * into mine from public.players
  where group_id = guest.group_id and user_id = me
  for update;
  if mine.is_active is false then
    raise exception 'removed';
  end if;

  -- Todavía no hay partidos, así que la otra ficha no tiene nada que perder.
  -- `matches` tendrá que impedirlo si ya ha jugado con ella
  delete from public.players where id = mine.id;
  update public.players set user_id = me where id = guest.id;
  delete from public.player_invites where player_id = guest.id;
  return guest.group_id;
end $$;

grant execute on function
  public.renew_player_invite(uuid),
  public.preview_player_invite(text),
  public.claim_player(text)
to authenticated;
