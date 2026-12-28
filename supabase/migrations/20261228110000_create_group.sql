-- Limpia un nombre escrito a mano y rechaza los vacíos o demasiado largos
create function private.clean_name(raw text, max_length int) returns text
language plpgsql immutable set search_path = '' as $$
declare
  clean text := btrim(regexp_replace(coalesce(raw, ''), '\s+', ' ', 'g'));
begin
  if char_length(clean) not between 1 and max_length then
    raise exception 'name_invalid';
  end if;
  return clean;
end $$;

-- Crea el grupo, te hace admin y crea tu ficha, todo o nada.
-- Los mensajes de error son claves: la app los traduce.
create function public.create_group(group_name text, member_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  new_group uuid;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;

  -- En fila si llegan varias a la vez, para que no se cuelen por encima del límite
  perform pg_advisory_xact_lock(hashtextextended('create_group:' || me::text, 0));
  if (select count(*) from public.groups where created_by = me) >= 5 then
    raise exception 'too_many_groups';
  end if;

  insert into public.groups (name, created_by)
  values (private.clean_name(group_name, 40), me)
  returning id into new_group;
  insert into public.group_admins (group_id, user_id) values (new_group, me);
  insert into public.players (group_id, user_id, display_name)
  values (new_group, me, private.clean_name(member_name, 30));

  return new_group;
end $$;

grant execute on function public.create_group(text, text) to authenticated;
