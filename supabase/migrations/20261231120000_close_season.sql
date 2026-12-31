create function public.close_season(target_season uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  season public.seasons := private.season_to_manage(target_season);
begin
  if season.closed_at is not null then
    raise exception 'season_closed';
  end if;
  update public.seasons set closed_at = clock_timestamp() where id = target_season;
end $$;

-- Por si se cerró sin querer. Solo la última: así nunca hay dos abiertas ni huecos en el historial
create function public.reopen_season(target_season uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  season public.seasons := private.season_to_manage(target_season);
begin
  if exists (
    select 1 from public.seasons
    where group_id = season.group_id and started_at > season.started_at
  ) then
    raise exception 'season_not_last';
  end if;
  update public.seasons set closed_at = null where id = target_season;
end $$;

grant execute on function public.close_season(uuid), public.reopen_season(uuid) to authenticated;
