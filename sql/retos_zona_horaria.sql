-- ============================================================
-- ArcoLog · Retos con zona horaria del usuario
-- Ejecutar UNA vez en el SQL Editor de Supabase (después de retos.sql)
-- ============================================================

-- Quita la versión antigua (sin parámetros) para que no haya dos funciones con el mismo nombre
drop function if exists sync_challenge_badges();

-- Concede insignias pendientes (mensuales y anuales). Recibe la fecha de hoy del usuario.
create or replace function sync_challenge_badges(p_today date default null)
returns text[] language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r record;
  yr int;
  n int;
  t int;
  new_codes text[] := '{}';
begin
  if uid is null then return new_codes; end if;

  for r in select * from challenges
           where starts_on <= coalesce(p_today, (now() at time zone 'Europe/Madrid')::date) loop
    if challenge_days(uid, r.starts_on, r.ends_on) >= r.goal then
      insert into challenge_badges (user_id, code) values (uid, r.code)
        on conflict do nothing;
      if found then new_codes := new_codes || r.code; end if;
    end if;
  end loop;

  for yr in select distinct extract(year from starts_on)::int from challenges loop
    select count(*) into n from challenge_badges
      where user_id = uid
        and split_part(code, '_', 1) = 'month'
        and split_part(code, '_', 2) = yr::text;
    foreach t in array array[3, 6, 9, 10] loop
      if n >= t then
        insert into challenge_badges (user_id, code)
          values (uid, 'year_' || yr || '_' || t)
          on conflict do nothing;
        if found then new_codes := new_codes || ('year_' || yr || '_' || t); end if;
      end if;
    end loop;
  end loop;

  return new_codes;
end;
$$;
grant execute on function sync_challenge_badges(date) to authenticated;
