-- Devuelve la temporada si quien llama es admin de su grupo. Bloquea el grupo antes de mirarla: si
-- otro admin la está cerrando, espera y la ve ya cerrada.
-- Una temporada inventada da la misma respuesta que una ajena.
create function private.season_to_manage(target_season uuid) returns public.seasons
language plpgsql set search_path = '' as $$
declare
  season public.seasons;
begin
  perform 1 from public.groups g
  where g.id = (select s.group_id from public.seasons s where s.id = target_season)
  for update;
  select * into season from public.seasons where id = target_season;
  perform private.require_admin(season.group_id);
  return season;
end $$;

-- Los límites de cada valor los ponen los `check` de la tabla
create function public.update_season(
  target_season uuid, new_name text,
  win int, draw int, goal int, assist int, own_goal int, clean_sheet int, mvp int,
  attendance int, hours int
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  season public.seasons := private.season_to_manage(target_season);
begin
  if season.closed_at is not null then
    raise exception 'season_closed';
  end if;
  update public.seasons set
    name = private.clean_name(new_name, 30),
    pts_win = win, pts_draw = draw, pts_goal = goal, pts_assist = assist,
    pts_own_goal = own_goal, pts_clean_sheet = clean_sheet, pts_mvp = mvp,
    min_attendance = attendance, voting_hours = hours
  where id = target_season;
exception
  when unique_violation then
    raise exception 'season_name_taken';
  when check_violation or not_null_violation then
    raise exception 'season_values_invalid';
end $$;

grant execute on function
  public.update_season(uuid, text, int, int, int, int, int, int, int, int, int)
to authenticated;
