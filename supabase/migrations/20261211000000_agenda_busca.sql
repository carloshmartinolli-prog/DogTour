-- Etapa 3: agenda dos dois lados e busca de passeadores
--
-- A semana é uma grade de 7 dias × 5 faixas. Cada célula vira um número
-- de 0 a 34: dia * 5 + faixa (dia 0 = segunda; faixa 0 = 6–9h).

-- Normaliza texto para comparar bairro e cidade ("São Paulo" = "sao paulo ").
create or replace function public.norm(t text)
returns text
language sql immutable set search_path = ''
as $$
  select nullif(translate(lower(trim(t)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '');
$$;

-- Grava a semana inteira de uma vez: passeador grava os horários livres,
-- tutor grava os horários em que o cão precisa passear. Roda com as
-- permissões de quem chama (RLS continua valendo).
create or replace function public.set_my_week(p_cells smallint[])
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role is null then
    raise exception 'sessão inválida';
  end if;
  if exists (select 1 from unnest(coalesce(p_cells, '{}')) c where c is null or c < 0 or c > 34) then
    raise exception 'horário inválido';
  end if;

  if v_role = 'walker' then
    delete from public.availability where walker_id = auth.uid();
    insert into public.availability (walker_id, day, slot)
      select distinct auth.uid(), c / 5, c % 5 from unnest(coalesce(p_cells, '{}')) c;
  elsif v_role = 'tutor' then
    delete from public.needs where tutor_id = auth.uid();
    insert into public.needs (tutor_id, day, slot)
      select distinct auth.uid(), c / 5, c % 5 from unnest(coalesce(p_cells, '{}')) c;
  else
    raise exception 'apenas tutores e passeadores têm agenda';
  end if;
end $$;

-- Busca do tutor: só passeadores verificados da mesma cidade, ordenados por
-- quantos horários do tutor eles cobrem, depois pelo bairro e pela nota.
-- Sem p_all, quem não cobre nenhum horário fica de fora (a menos que o tutor
-- ainda não tenha marcado a agenda).
create or replace function public.search_walkers(p_all boolean default false)
returns table (
  id uuid,
  full_name text,
  neighborhood text,
  city text,
  avatar_url text,
  bio text,
  experience_years smallint,
  price_30 numeric,
  price_60 numeric,
  tags text[],
  is_founder boolean,
  rating_avg numeric,
  rating_count integer,
  matches integer,
  same_neighborhood boolean
)
language sql stable security invoker set search_path = ''
as $$
  with me as (
    select public.norm(neighborhood) as hood, public.norm(city) as city
      from public.profiles where id = auth.uid()
  ),
  my_needs as (
    select day, slot from public.needs where tutor_id = auth.uid()
  ),
  result as (
    select p.id, p.full_name, p.neighborhood, p.city, p.avatar_url,
           w.bio, w.experience_years, w.price_30, w.price_60, w.tags,
           w.is_founder, w.rating_avg, w.rating_count,
           (select count(*)::integer
              from public.availability a
              join my_needs n on n.day = a.day and n.slot = a.slot
             where a.walker_id = w.id) as matches,
           coalesce(public.norm(p.neighborhood) = me.hood, false) as same_neighborhood
      from public.walker_profiles w
      join public.profiles p on p.id = w.id
     cross join me
     where w.verification = 'aprovado'
       and (me.city is null or public.norm(p.city) = me.city)
  )
  select * from result r
   where p_all or r.matches > 0 or not exists (select 1 from my_needs)
   order by r.matches desc, r.same_neighborhood desc, r.rating_avg desc, r.rating_count desc, r.full_name
   limit 50;
$$;

revoke execute on function public.set_my_week(smallint[]) from public, anon;
revoke execute on function public.search_walkers(boolean) from public, anon;
grant execute on function public.set_my_week(smallint[]) to authenticated;
grant execute on function public.search_walkers(boolean) to authenticated;
