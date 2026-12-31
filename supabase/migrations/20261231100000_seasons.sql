-- Temporadas de cada grupo y cuánto vale cada cosa. Ver spec/SPEC-seasons.md

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 30),
  -- La hora exacta, y no la de la transacción: ordena las temporadas sin empates
  started_at timestamptz not null default clock_timestamp(),
  -- null = abierta
  closed_at timestamptz check (closed_at >= started_at),
  -- Los valores de partida están solo aquí. 0 = no puntúa
  pts_win int not null default 3 check (pts_win between 0 and 20),
  pts_draw int not null default 1 check (pts_draw between 0 and 20),
  pts_goal int not null default 2 check (pts_goal between 0 and 20),
  pts_assist int not null default 1 check (pts_assist between 0 and 20),
  pts_own_goal int not null default -1 check (pts_own_goal between -20 and 0),
  pts_clean_sheet int not null default 2 check (pts_clean_sheet between 0 and 20),
  pts_mvp int not null default 3 check (pts_mvp between 0 and 20),
  -- Porcentaje de partidos que hay que jugar para optar al premio
  min_attendance int not null default 50 check (min_attendance between 0 and 100),
  voting_hours int not null default 48 check (voting_hours between 1 and 168)
);
create unique index seasons_one_open on public.seasons (group_id) where closed_at is null;
create unique index seasons_name on public.seasons (group_id, lower(name));

alter table public.seasons enable row level security;
grant select on public.seasons to authenticated;
create policy "Los miembros ven las temporadas" on public.seasons
  for select to authenticated using (private.is_group_member(group_id));

-- La primera usa los valores de partida. Las demás copian los de la última
create function public.start_season(target_group uuid, season_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  clean text := private.clean_name(season_name, 30);
  previous public.seasons;
  new_season uuid;
begin
  -- En fila si dos admins la empiezan a la vez: el segundo ve la del primero
  perform 1 from public.groups where id = target_group for update;
  perform private.require_admin(target_group);

  select * into previous from public.seasons
  where group_id = target_group order by started_at desc limit 1;
  if previous.id is null then
    insert into public.seasons (group_id, name) values (target_group, clean)
    returning id into new_season;
    return new_season;
  end if;
  if previous.closed_at is null then
    raise exception 'season_open';
  end if;

  insert into public.seasons (
    group_id, name, pts_win, pts_draw, pts_goal, pts_assist, pts_own_goal, pts_clean_sheet,
    pts_mvp, min_attendance, voting_hours
  ) values (
    target_group, clean, previous.pts_win, previous.pts_draw, previous.pts_goal,
    previous.pts_assist, previous.pts_own_goal, previous.pts_clean_sheet, previous.pts_mvp,
    previous.min_attendance, previous.voting_hours
  ) returning id into new_season;
  return new_season;
exception when unique_violation then
  raise exception 'season_name_taken';
end $$;

grant execute on function public.start_season(uuid, text) to authenticated;
