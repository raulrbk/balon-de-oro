create extension if not exists pgcrypto with schema extensions;

create function private.require_admin(target_group uuid) returns void
language plpgsql stable set search_path = '' as $$
begin
  if not private.is_group_admin(target_group) then
    raise exception 'not_admin';
  end if;
end $$;

-- Crea el enlace o sustituye al que hubiera, que deja de servir
create function public.renew_invite(target_group uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  new_token text := encode(extensions.gen_random_bytes(16), 'hex');
begin
  perform private.require_admin(target_group);
  insert into public.group_invites (group_id, token, expires_at, created_by)
  values (target_group, new_token, now() + interval '7 days', auth.uid())
  on conflict (group_id) do update
    set token = excluded.token, expires_at = excluded.expires_at,
        created_by = excluded.created_by, created_at = now();
  return new_token;
end $$;

create function public.revoke_invite(target_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(target_group);
  delete from public.group_invites where group_id = target_group;
end $$;

-- Inventado, caducado o anulado: siempre la misma respuesta, para no dar pistas
create function private.group_for_invite(invite_token text) returns uuid
language plpgsql stable set search_path = '' as $$
declare
  found_group uuid;
begin
  select group_id into found_group from public.group_invites
  where token = invite_token and expires_at > now();
  if found_group is null then
    raise exception 'invite_invalid';
  end if;
  return found_group;
end $$;

-- Lo mínimo para decidir si unirse. El id del grupo solo se da a quien ya está dentro
create function public.preview_invite(invite_token text)
returns table (group_name text, status text, group_id uuid)
language plpgsql stable security definer set search_path = '' as $$
declare
  target uuid := private.group_for_invite(invite_token);
begin
  return query
    select g.name,
      case when p.id is null then 'invited' when p.is_active then 'member' else 'removed' end,
      case when p.is_active then g.id end
    from public.groups g
    left join public.players p on p.group_id = g.id and p.user_id = auth.uid()
    where g.id = target;
end $$;

create function public.join_group(invite_token text, member_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  target uuid := private.group_for_invite(invite_token);
  was_active boolean;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;

  select is_active into was_active from public.players where group_id = target and user_id = me;
  if was_active then
    return target;
  elsif was_active is false then
    raise exception 'removed';
  end if;

  begin
    -- `do nothing`: dos toques seguidos en "Unirme" no son un error
    insert into public.players (group_id, user_id, display_name)
    values (target, me, private.clean_name(member_name, 30))
    on conflict (group_id, user_id) do nothing;
  exception when unique_violation then
    raise exception 'name_taken';
  end;
  return target;
end $$;

grant execute on function
  public.renew_invite(uuid),
  public.revoke_invite(uuid),
  public.preview_invite(text),
  public.join_group(text, text)
to authenticated;
