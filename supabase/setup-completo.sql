-- DogTour: banco completo para um projeto Supabase NOVO (vazio).
-- Gerado juntando supabase/migrations/*.sql em ordem. Não edite à mão:
-- mude as migrations e gere de novo com:
--   for m in supabase/migrations/*.sql; do cat "$m"; echo; done
-- Rode UMA vez, inteiro, no SQL Editor do projeto novo.

-- ===== 20261207000000_base.sql =====
-- DogTour: esquema base da fase 1
-- Usuários (tutor, passeador, admin), pets, agenda, percursos, passeios,
-- avaliações e verificação. Toda tabela tem RLS: cada usuário só lê e altera
-- o que é dele. Colunas sensíveis (papel, verificação, nota) só mudam por
-- funções do servidor, nunca direto pelo app.

-- ---------------------------------------------------------------- tipos
create type public.user_role as enum ('tutor', 'walker', 'admin');
create type public.verification_status as enum ('pendente', 'em_analise', 'aprovado', 'recusado');
create type public.walk_status as enum ('pendente', 'aceito', 'recusado', 'cancelado', 'concluido');
create type public.walk_kind as enum ('apresentacao', 'passeio');
create type public.pet_size as enum ('pequeno', 'medio', 'grande');

-- ---------------------------------------------------------------- perfis
-- Dados públicos de qualquer usuário (nome, bairro, foto).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'tutor',
  full_name text not null check (char_length(full_name) between 2 and 120),
  neighborhood text check (char_length(neighborhood) <= 80),
  city text check (char_length(city) <= 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Dados privados: só o próprio usuário enxerga.
create table public.profile_private (
  id uuid primary key references public.profiles (id) on delete cascade,
  phone text check (char_length(phone) <= 30),
  updated_at timestamptz not null default now()
);

-- Perfil profissional do passeador.
create table public.walker_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  bio text check (char_length(bio) <= 1000),
  experience_years smallint check (experience_years between 0 and 60),
  price_30 numeric(8, 2) check (price_30 >= 0),
  price_60 numeric(8, 2) check (price_60 >= 0),
  tags text[] not null default '{}',
  verification public.verification_status not null default 'pendente',
  is_founder boolean not null default false,
  founder_until date,
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- pets
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  breed text check (char_length(breed) <= 60),
  birth_year smallint check (birth_year between 1990 and 2100),
  size public.pet_size not null default 'medio',
  temperament text check (char_length(temperament) <= 300),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);
create index pets_tutor_idx on public.pets (tutor_id);

-- ---------------------------------------------------------------- agenda
-- Semana em grade: dia 0 = segunda ... 6 = domingo;
-- faixa 0 = 6–9h, 1 = 9–12h, 2 = 12–15h, 3 = 15–18h, 4 = 18–21h.
create table public.availability (
  walker_id uuid not null references public.walker_profiles (id) on delete cascade,
  day smallint not null check (day between 0 and 6),
  slot smallint not null check (slot between 0 and 4),
  primary key (walker_id, day, slot)
);

create table public.needs (
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  day smallint not null check (day between 0 and 6),
  slot smallint not null check (slot between 0 and 4),
  primary key (tutor_id, day, slot)
);

-- ---------------------------------------------------------------- percursos
create table public.routes (
  id uuid primary key default gen_random_uuid(),
  walker_id uuid not null references public.walker_profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  distance_km numeric(4, 1) check (distance_km > 0),
  duration_min smallint check (duration_min between 5 and 240),
  path jsonb,
  created_at timestamptz not null default now()
);
create index routes_walker_idx on public.routes (walker_id);

-- ---------------------------------------------------------------- passeios
create table public.walks (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  walker_id uuid not null references public.walker_profiles (id) on delete cascade,
  pet_id uuid not null references public.pets (id) on delete cascade,
  kind public.walk_kind not null default 'passeio',
  scheduled_at timestamptz not null,
  duration_min smallint not null check (duration_min in (15, 30, 60)),
  price numeric(8, 2) not null default 0 check (price >= 0),
  status public.walk_status not null default 'pendente',
  message text check (char_length(message) <= 500),
  route_id uuid references public.routes (id) on delete set null,
  summary text check (char_length(summary) <= 1000),
  started_at timestamptz,
  finished_at timestamptz,
  start_photo_path text,
  end_photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index walks_tutor_idx on public.walks (tutor_id, scheduled_at desc);
create index walks_walker_idx on public.walks (walker_id, scheduled_at desc);

-- ---------------------------------------------------------------- avaliações
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  walk_id uuid not null unique references public.walks (id) on delete cascade,
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  walker_id uuid not null references public.walker_profiles (id) on delete cascade,
  punctuality smallint not null check (punctuality between 1 and 5),
  care smallint not null check (care between 1 and 5),
  communication smallint not null check (communication between 1 and 5),
  route_score smallint not null check (route_score between 1 and 5),
  comment text check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);
create index reviews_walker_idx on public.reviews (walker_id, created_at desc);

-- ---------------------------------------------------------------- verificação
create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  walker_id uuid not null references public.walker_profiles (id) on delete cascade,
  document_path text not null,
  selfie_path text not null,
  background_check_path text not null,
  background_check_date date not null,
  status public.verification_status not null default 'em_analise',
  reviewer_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id)
);
create index verifications_walker_idx on public.verifications (walker_id, submitted_at desc);

-- ---------------------------------------------------------------- funções
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger profile_private_touch before update on public.profile_private
  for each row execute function public.touch_updated_at();
create trigger walker_profiles_touch before update on public.walker_profiles
  for each row execute function public.touch_updated_at();
create trigger walks_touch before update on public.walks
  for each row execute function public.touch_updated_at();

-- Cria o perfil quando alguém se cadastra. O papel vem do formulário de
-- cadastro, mas "admin" nunca é aceito por esse caminho.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_role public.user_role := case
    when new.raw_user_meta_data ->> 'role' = 'walker' then 'walker'::public.user_role
    else 'tutor'::public.user_role
  end;
begin
  insert into public.profiles (id, role, full_name, neighborhood, city)
  values (
    new.id,
    v_role,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Sem nome'),
    nullif(trim(new.raw_user_meta_data ->> 'neighborhood'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'city'), '')
  );
  insert into public.profile_private (id, phone)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'phone'), ''));
  if v_role = 'walker' then
    insert into public.walker_profiles (id) values (new.id);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Ao enviar documentos, o passeador entra em análise.
create or replace function public.on_verification_submitted()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.walker_profiles set verification = 'em_analise' where id = new.walker_id;
  return new;
end $$;

create trigger verification_submitted after insert on public.verifications
  for each row execute function public.on_verification_submitted();

-- Admin aprova ou recusa: o status do passeador acompanha.
create or replace function public.review_verification(p_id uuid, p_status public.verification_status, p_note text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_walker uuid;
begin
  if not public.is_admin() then
    raise exception 'apenas administradores';
  end if;
  if p_status not in ('aprovado', 'recusado') then
    raise exception 'status inválido';
  end if;
  update public.verifications
     set status = p_status, reviewer_note = p_note, reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_id
  returning walker_id into v_walker;
  if v_walker is null then
    raise exception 'verificação não encontrada';
  end if;
  update public.walker_profiles set verification = p_status where id = v_walker;
end $$;

-- Mantém a nota média do passeador atualizada a cada avaliação.
create or replace function public.on_review_created()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.walker_profiles w
     set rating_count = s.n, rating_avg = s.avg
    from (
      select count(*) as n,
             round(avg((punctuality + care + communication + route_score) / 4.0), 2) as avg
        from public.reviews where walker_id = new.walker_id
    ) s
   where w.id = new.walker_id;
  return new;
end $$;

create trigger review_created after insert on public.reviews
  for each row execute function public.on_review_created();

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.walker_profiles enable row level security;
alter table public.pets enable row level security;
alter table public.availability enable row level security;
alter table public.needs enable row level security;
alter table public.routes enable row level security;
alter table public.walks enable row level security;
alter table public.reviews enable row level security;
alter table public.verifications enable row level security;

-- Visitantes sem login não leem nada.
revoke all on all tables in schema public from anon;

-- Colunas que o próprio usuário pode alterar; o resto fica travado.
revoke insert, update on public.profiles from authenticated;
grant update (full_name, neighborhood, city, avatar_url) on public.profiles to authenticated;
revoke insert on public.profile_private from authenticated;
revoke insert, update on public.walker_profiles from authenticated;
grant update (bio, experience_years, price_30, price_60, tags) on public.walker_profiles to authenticated;
revoke update on public.verifications from authenticated;
revoke update, delete on public.reviews from authenticated;
revoke update on public.walks from authenticated;
grant update (status, message, route_id, summary, started_at, finished_at, start_photo_path, end_photo_path) on public.walks to authenticated;

-- profiles
create policy "perfis visíveis para usuários logados" on public.profiles
  for select to authenticated using (true);
create policy "usuário edita o próprio perfil" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- profile_private
create policy "dados privados: só o dono lê" on public.profile_private
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "dados privados: só o dono edita" on public.profile_private
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- walker_profiles
create policy "perfis de passeador visíveis" on public.walker_profiles
  for select to authenticated using (true);
create policy "passeador edita o próprio perfil" on public.walker_profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- pets
create policy "tutor vê seus pets e passeador vê pets dos seus passeios" on public.pets
  for select to authenticated using (
    tutor_id = auth.uid()
    or exists (select 1 from public.walks w where w.pet_id = pets.id and w.walker_id = auth.uid())
    or public.is_admin()
  );
create policy "tutor cadastra seus pets" on public.pets
  for insert to authenticated with check (tutor_id = auth.uid());
create policy "tutor edita seus pets" on public.pets
  for update to authenticated using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());
create policy "tutor remove seus pets" on public.pets
  for delete to authenticated using (tutor_id = auth.uid());

-- availability
create policy "agenda dos passeadores visível" on public.availability
  for select to authenticated using (true);
create policy "passeador abre horários" on public.availability
  for insert to authenticated with check (walker_id = auth.uid());
create policy "passeador fecha horários" on public.availability
  for delete to authenticated using (walker_id = auth.uid());

-- needs
create policy "tutor vê seus horários" on public.needs
  for select to authenticated using (tutor_id = auth.uid());
create policy "tutor marca horários" on public.needs
  for insert to authenticated with check (tutor_id = auth.uid());
create policy "tutor desmarca horários" on public.needs
  for delete to authenticated using (tutor_id = auth.uid());

-- routes
create policy "percursos visíveis" on public.routes
  for select to authenticated using (true);
create policy "passeador cria percursos" on public.routes
  for insert to authenticated with check (walker_id = auth.uid());
create policy "passeador edita percursos" on public.routes
  for update to authenticated using (walker_id = auth.uid()) with check (walker_id = auth.uid());
create policy "passeador remove percursos" on public.routes
  for delete to authenticated using (walker_id = auth.uid());

-- walks (as transições de status ganham funções próprias na etapa 4)
create policy "participantes veem o passeio" on public.walks
  for select to authenticated using (tutor_id = auth.uid() or walker_id = auth.uid() or public.is_admin());
create policy "tutor pede passeio com seu pet" on public.walks
  for insert to authenticated with check (
    tutor_id = auth.uid()
    and status = 'pendente'
    and exists (select 1 from public.pets p where p.id = pet_id and p.tutor_id = auth.uid())
  );
create policy "participantes atualizam o passeio" on public.walks
  for update to authenticated using (tutor_id = auth.uid() or walker_id = auth.uid())
  with check (tutor_id = auth.uid() or walker_id = auth.uid());

-- reviews: só quem concluiu o passeio avalia, uma vez
create policy "avaliações visíveis" on public.reviews
  for select to authenticated using (true);
create policy "tutor avalia passeio concluído" on public.reviews
  for insert to authenticated with check (
    tutor_id = auth.uid()
    and exists (
      select 1 from public.walks w
       where w.id = walk_id and w.tutor_id = auth.uid()
         and w.walker_id = reviews.walker_id and w.status = 'concluido'
    )
  );

-- verifications
create policy "passeador vê suas verificações" on public.verifications
  for select to authenticated using (walker_id = auth.uid() or public.is_admin());
create policy "passeador envia verificação" on public.verifications
  for insert to authenticated with check (walker_id = auth.uid() and status = 'em_analise');

-- ---------------------------------------------------------------- arquivos
-- avatares: público; verificacoes e passeios: privados.
-- Cada arquivo fica numa pasta com o id do dono: <user_id>/arquivo.jpg
insert into storage.buckets (id, name, public) values
  ('avatares', 'avatares', true),
  ('verificacoes', 'verificacoes', false),
  ('passeios', 'passeios', false)
on conflict (id) do nothing;

create policy "avatar: dono envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar: dono atualiza" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "verificação: dono envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'verificacoes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "verificação: dono e admin leem" on storage.objects
  for select to authenticated
  using (bucket_id = 'verificacoes' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "passeio: passeador envia fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'passeios' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "passeio: participantes leem fotos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'passeios' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.walks w
         where w.tutor_id = auth.uid()
           and (w.start_photo_path = storage.objects.name or w.end_photo_path = storage.objects.name)
      )
      or public.is_admin()
    )
  );

-- ===== 20261208000000_verificacao.sql =====
-- Etapa 2: verificação dos passeadores

-- Limites dos arquivos enviados.
update storage.buckets
   set file_size_limit = 10485760,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
 where id = 'verificacoes';
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id in ('avatares', 'passeios');

-- No máximo uma verificação em análise por passeador.
create unique index verifications_one_open on public.verifications (walker_id)
  where status = 'em_analise';

-- A certidão precisa ser recente (até 90 dias) e não pode ter data futura.
alter table public.verifications
  add constraint verifications_background_recent
  check (background_check_date <= (submitted_at at time zone 'America/Sao_Paulo')::date
     and background_check_date >= (submitted_at at time zone 'America/Sao_Paulo')::date - 90);

-- Recusa sempre explica o motivo para o passeador.
create or replace function public.review_verification(p_id uuid, p_status public.verification_status, p_note text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_walker uuid;
begin
  if not public.is_admin() then
    raise exception 'apenas administradores';
  end if;
  if p_status not in ('aprovado', 'recusado') then
    raise exception 'status inválido';
  end if;
  if p_status = 'recusado' and coalesce(trim(p_note), '') = '' then
    raise exception 'informe o motivo da recusa';
  end if;
  update public.verifications
     set status = p_status, reviewer_note = nullif(trim(p_note), ''), reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_id and status = 'em_analise'
  returning walker_id into v_walker;
  if v_walker is null then
    raise exception 'verificação não encontrada ou já analisada';
  end if;
  update public.walker_profiles set verification = p_status where id = v_walker;
end $$;

-- ===== 20261211000000_agenda_busca.sql =====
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

-- ===== 20261216000000_pedidos.sql =====
-- Etapa 4: pedido, aceite, recusa, cancelamento e passeio de apresentação
--
-- Regras:
-- * O primeiro passeio entre um tutor e um passeador é sempre a apresentação:
--   15 minutos, grátis, com o tutor junto. Passeios normais (30 ou 60 min, pelo
--   preço do passeador) só depois de uma apresentação concluída.
-- * O pedido precisa cair dentro de um horário livre da agenda do passeador.
-- * Toda mudança de status passa por função do banco; o app não altera a
--   tabela de passeios diretamente.
-- * Telefone só aparece para a outra parte depois do aceite.

-- ---------------------------------------------------------------- colunas
alter table public.walks
  add column meeting_point text check (char_length(meeting_point) <= 200),
  add column walker_note text check (char_length(walker_note) <= 300),
  add column cancelled_by uuid references public.profiles (id),
  add column cancel_reason text check (char_length(cancel_reason) <= 300),
  add column responded_at timestamptz;

-- ---------------------------------------------------------------- permissões
-- Nada de inserir ou alterar passeios direto pelo app: só pelas funções abaixo.
drop policy if exists "tutor pede passeio com seu pet" on public.walks;
drop policy if exists "participantes atualizam o passeio" on public.walks;
revoke insert, update, delete on public.walks from authenticated;

-- ---------------------------------------------------------------- auxiliares
-- Faixa da agenda (0 a 4) de um horário em São Paulo, ou null fora das faixas.
create or replace function public.slot_of(p_at timestamptz)
returns smallint
language sql stable set search_path = ''
as $$
  select case
    when h >= 6 and h < 21 then ((h - 6) / 3)::smallint
  end
  from (select extract(hour from p_at at time zone 'America/Sao_Paulo')::int as h) x;
$$;

-- Dia da semana na grade (0 = segunda ... 6 = domingo), em São Paulo.
create or replace function public.day_of(p_at timestamptz)
returns smallint
language sql stable set search_path = ''
as $$
  select (extract(isodow from p_at at time zone 'America/Sao_Paulo')::int - 1)::smallint;
$$;

-- O tutor já fez a apresentação com esse passeador?
create or replace function public.intro_done(p_tutor uuid, p_walker uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.walks
     where tutor_id = p_tutor and walker_id = p_walker
       and kind = 'apresentacao' and status = 'concluido'
  );
$$;

-- ---------------------------------------------------------------- pedir
create or replace function public.request_walk(
  p_walker uuid,
  p_pet uuid,
  p_at timestamptz,
  p_duration smallint,
  p_meeting text,
  p_message text default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_tutor uuid := auth.uid();
  v_kind public.walk_kind;
  v_price numeric(8, 2);
  v_w public.walker_profiles%rowtype;
  v_slot smallint := public.slot_of(p_at);
  v_end_slot smallint;
  v_id uuid;
begin
  if not exists (select 1 from public.profiles where id = v_tutor and role = 'tutor') then
    raise exception 'apenas tutores pedem passeios';
  end if;
  if not exists (select 1 from public.pets where id = p_pet and tutor_id = v_tutor) then
    raise exception 'pet não encontrado';
  end if;
  select * into v_w from public.walker_profiles where id = p_walker;
  if v_w.id is null or v_w.verification <> 'aprovado' then
    raise exception 'passeador indisponível';
  end if;
  if p_at < now() + interval '2 hours' or p_at > now() + interval '30 days' then
    raise exception 'escolha um horário entre 2 horas e 30 dias a partir de agora';
  end if;
  if extract(minute from p_at)::int % 15 <> 0 then
    raise exception 'horário inválido';
  end if;
  if coalesce(trim(p_meeting), '') = '' then
    raise exception 'informe o ponto de encontro';
  end if;

  -- Apresentação primeiro; passeio normal só depois dela.
  if public.intro_done(v_tutor, p_walker) then
    if p_duration not in (30, 60) then
      raise exception 'duração inválida';
    end if;
    v_kind := 'passeio';
    v_price := case p_duration when 30 then v_w.price_30 else v_w.price_60 end;
    if v_price is null then
      raise exception 'passeador ainda sem preço para essa duração';
    end if;
  else
    if p_duration <> 15 then
      raise exception 'o primeiro passeio é a apresentação de 15 minutos';
    end if;
    if exists (
      select 1 from public.walks
       where tutor_id = v_tutor and walker_id = p_walker
         and kind = 'apresentacao'
         and (status = 'aceito' or (status = 'pendente' and scheduled_at > now()))
    ) then
      raise exception 'já existe uma apresentação em andamento com esse passeador';
    end if;
    v_kind := 'apresentacao';
    v_price := 0;
  end if;

  -- O passeio inteiro precisa caber num horário livre do passeador.
  v_end_slot := public.slot_of(p_at + make_interval(mins => p_duration) - interval '1 minute');
  if v_slot is null or v_end_slot is distinct from v_slot or not exists (
    select 1 from public.availability
     where walker_id = p_walker and day = public.day_of(p_at) and slot = v_slot
  ) then
    raise exception 'o passeador não está livre nesse horário';
  end if;

  -- Não pode bater com outro passeio já confirmado do passeador.
  if exists (
    select 1 from public.walks
     where walker_id = p_walker and status = 'aceito'
       and tstzrange(scheduled_at, scheduled_at + make_interval(mins => duration_min))
           && tstzrange(p_at, p_at + make_interval(mins => p_duration))
  ) then
    raise exception 'o passeador já tem um passeio confirmado nesse horário';
  end if;

  -- Freio contra pedidos em massa.
  if (select count(*) from public.walks where tutor_id = v_tutor and status = 'pendente') >= 10 then
    raise exception 'você tem muitos pedidos aguardando resposta';
  end if;

  insert into public.walks (tutor_id, walker_id, pet_id, kind, scheduled_at, duration_min, price, status, message, meeting_point)
  values (v_tutor, p_walker, p_pet, v_kind, p_at, p_duration, v_price, 'pendente',
          nullif(trim(p_message), ''), trim(p_meeting))
  returning id into v_id;
  return v_id;
end $$;

-- ---------------------------------------------------------------- responder
create or replace function public.respond_walk(p_walk uuid, p_accept boolean, p_note text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v public.walks%rowtype;
begin
  select * into v from public.walks where id = p_walk for update;
  if v.id is null or v.walker_id <> auth.uid() then
    raise exception 'passeio não encontrado';
  end if;
  if v.status <> 'pendente' then
    raise exception 'esse pedido já foi respondido';
  end if;
  if p_accept and v.scheduled_at <= now() then
    raise exception 'o horário desse pedido já passou';
  end if;
  if p_accept and exists (
    select 1 from public.walks
     where walker_id = v.walker_id and status = 'aceito' and id <> v.id
       and tstzrange(scheduled_at, scheduled_at + make_interval(mins => duration_min))
           && tstzrange(v.scheduled_at, v.scheduled_at + make_interval(mins => v.duration_min))
  ) then
    raise exception 'você já tem um passeio confirmado nesse horário';
  end if;

  update public.walks
     set status = case when p_accept then 'aceito'::public.walk_status else 'recusado'::public.walk_status end,
         walker_note = nullif(trim(p_note), ''),
         responded_at = now()
   where id = v.id;
end $$;

-- ---------------------------------------------------------------- cancelar
create or replace function public.cancel_walk(p_walk uuid, p_reason text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v public.walks%rowtype;
begin
  select * into v from public.walks where id = p_walk for update;
  if v.id is null or auth.uid() not in (v.tutor_id, v.walker_id) then
    raise exception 'passeio não encontrado';
  end if;
  if v.status not in ('pendente', 'aceito') then
    raise exception 'esse passeio não pode mais ser cancelado';
  end if;
  if v.status = 'aceito' and v.scheduled_at <= now() then
    raise exception 'o passeio já começou';
  end if;
  if v.status = 'aceito' and coalesce(trim(p_reason), '') = '' then
    raise exception 'informe o motivo do cancelamento';
  end if;

  update public.walks
     set status = 'cancelado', cancelled_by = auth.uid(), cancel_reason = nullif(trim(p_reason), '')
   where id = v.id;
end $$;

-- ---------------------------------------------------------------- concluir
-- Na etapa 5 a conclusão passa a exigir as fotos de início e fim.
create or replace function public.complete_walk(p_walk uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v public.walks%rowtype;
begin
  select * into v from public.walks where id = p_walk for update;
  if v.id is null or v.walker_id <> auth.uid() then
    raise exception 'passeio não encontrado';
  end if;
  if v.status <> 'aceito' then
    raise exception 'só passeios confirmados podem ser concluídos';
  end if;
  if now() < v.scheduled_at then
    raise exception 'o passeio ainda não começou';
  end if;

  update public.walks
     set status = 'concluido', finished_at = now(), started_at = coalesce(started_at, scheduled_at)
   where id = v.id;
end $$;

-- ---------------------------------------------------------------- contato
-- Telefone da outra parte, só para passeios confirmados ou concluídos.
create or replace function public.walk_contact(p_walk uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select pp.phone
    from public.walks w
    join public.profile_private pp
      on pp.id = case when w.tutor_id = auth.uid() then w.walker_id else w.tutor_id end
   where w.id = p_walk
     and auth.uid() in (w.tutor_id, w.walker_id)
     and w.status in ('aceito', 'concluido');
$$;

-- ---------------------------------------------------------------- execução
revoke execute on function public.intro_done(uuid, uuid) from public, anon;
revoke execute on function public.request_walk(uuid, uuid, timestamptz, smallint, text, text) from public, anon;
revoke execute on function public.respond_walk(uuid, boolean, text) from public, anon;
revoke execute on function public.cancel_walk(uuid, text) from public, anon;
revoke execute on function public.complete_walk(uuid) from public, anon;
revoke execute on function public.walk_contact(uuid) from public, anon;
grant execute on function public.intro_done(uuid, uuid) to authenticated;
grant execute on function public.request_walk(uuid, uuid, timestamptz, smallint, text, text) to authenticated;
grant execute on function public.respond_walk(uuid, boolean, text) to authenticated;
grant execute on function public.cancel_walk(uuid, text) to authenticated;
grant execute on function public.complete_walk(uuid) to authenticated;
grant execute on function public.walk_contact(uuid) to authenticated;

-- ===== 20261217000000_fotos_avaliacoes.sql =====
-- Etapa 5: fotos de início e fim, resumo e avaliações
--
-- Regras:
-- * Passeio normal: o passeador inicia com uma foto (até 15 min antes do
--   horário) e finaliza com outra foto e um resumo. O horário de cada foto é
--   registrado pelo servidor, não pelo celular.
-- * Apresentação (15 min, tutor junto): continua sendo concluída sem fotos.
-- * A foto precisa existir de verdade no armazenamento, na pasta do passeador
--   e do passeio.
-- * Avaliação: só o tutor, só passeio concluído, uma vez, até 14 dias depois.

-- ---------------------------------------------------------------- auxiliar
-- A foto existe no bucket "passeios", dentro de <passeador>/<passeio>/?
create or replace function public.walk_photo_ok(p_walk public.walks, p_path text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_path like p_walk.walker_id::text || '/' || p_walk.id::text || '/%'
     and exists (select 1 from storage.objects where bucket_id = 'passeios' and name = p_path);
$$;
revoke execute on function public.walk_photo_ok(public.walks, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- iniciar
create or replace function public.start_walk(p_walk uuid, p_photo text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v public.walks%rowtype;
begin
  select * into v from public.walks where id = p_walk for update;
  if v.id is null or v.walker_id <> auth.uid() then
    raise exception 'passeio não encontrado';
  end if;
  if v.kind <> 'passeio' then
    raise exception 'a apresentação não usa fotos: basta concluir';
  end if;
  if v.status <> 'aceito' or v.started_at is not null then
    raise exception 'esse passeio não pode ser iniciado';
  end if;
  if now() < v.scheduled_at - interval '15 minutes' then
    raise exception 'o passeio só pode ser iniciado a partir de 15 minutos antes do horário';
  end if;
  if not public.walk_photo_ok(v, p_photo) then
    raise exception 'foto de início não encontrada; envie de novo';
  end if;

  update public.walks set started_at = now(), start_photo_path = p_photo where id = v.id;
end $$;

-- ---------------------------------------------------------------- finalizar
create or replace function public.finish_walk(p_walk uuid, p_photo text, p_summary text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v public.walks%rowtype;
begin
  select * into v from public.walks where id = p_walk for update;
  if v.id is null or v.walker_id <> auth.uid() then
    raise exception 'passeio não encontrado';
  end if;
  if v.status <> 'aceito' or v.started_at is null then
    raise exception 'inicie o passeio antes de finalizar';
  end if;
  if char_length(coalesce(trim(p_summary), '')) < 10 then
    raise exception 'conte em poucas palavras como foi o passeio';
  end if;
  if not public.walk_photo_ok(v, p_photo) then
    raise exception 'foto de fim não encontrada; envie de novo';
  end if;
  if p_photo = v.start_photo_path then
    raise exception 'a foto de fim precisa ser diferente da de início';
  end if;

  update public.walks
     set status = 'concluido', finished_at = now(), end_photo_path = p_photo, summary = trim(p_summary)
   where id = v.id;
end $$;

-- ---------------------------------------------------------------- concluir
-- Agora só para a apresentação; passeio normal termina com finish_walk.
create or replace function public.complete_walk(p_walk uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v public.walks%rowtype;
begin
  select * into v from public.walks where id = p_walk for update;
  if v.id is null or v.walker_id <> auth.uid() then
    raise exception 'passeio não encontrado';
  end if;
  if v.kind <> 'apresentacao' then
    raise exception 'passeio normal termina com a foto de fim e o resumo';
  end if;
  if v.status <> 'aceito' then
    raise exception 'só passeios confirmados podem ser concluídos';
  end if;
  if now() < v.scheduled_at then
    raise exception 'o passeio ainda não começou';
  end if;

  update public.walks
     set status = 'concluido', finished_at = now(), started_at = coalesce(started_at, scheduled_at)
   where id = v.id;
end $$;

-- ---------------------------------------------------------------- cancelar
-- Passeio já iniciado (com foto) não pode mais ser cancelado.
create or replace function public.cancel_walk(p_walk uuid, p_reason text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v public.walks%rowtype;
begin
  select * into v from public.walks where id = p_walk for update;
  if v.id is null or auth.uid() not in (v.tutor_id, v.walker_id) then
    raise exception 'passeio não encontrado';
  end if;
  if v.status not in ('pendente', 'aceito') then
    raise exception 'esse passeio não pode mais ser cancelado';
  end if;
  if v.status = 'aceito' and (v.scheduled_at <= now() or v.started_at is not null) then
    raise exception 'o passeio já começou';
  end if;
  if v.status = 'aceito' and coalesce(trim(p_reason), '') = '' then
    raise exception 'informe o motivo do cancelamento';
  end if;

  update public.walks
     set status = 'cancelado', cancelled_by = auth.uid(), cancel_reason = nullif(trim(p_reason), '')
   where id = v.id;
end $$;

-- ---------------------------------------------------------------- avaliações
-- Prazo de 14 dias depois do passeio para avaliar.
drop policy if exists "tutor avalia passeio concluído" on public.reviews;
create policy "tutor avalia passeio concluído" on public.reviews
  for insert to authenticated with check (
    tutor_id = auth.uid()
    and exists (
      select 1 from public.walks w
       where w.id = walk_id and w.tutor_id = auth.uid()
         and w.walker_id = reviews.walker_id and w.status = 'concluido'
         and w.finished_at > now() - interval '14 days'
    )
  );

-- ---------------------------------------------------------------- execução
revoke execute on function public.start_walk(uuid, text) from public, anon;
revoke execute on function public.finish_walk(uuid, text, text) from public, anon;
grant execute on function public.start_walk(uuid, text) to authenticated;
grant execute on function public.finish_walk(uuid, text, text) to authenticated;

-- ===== 20261218000000_excluir_conta.sql =====
-- DogTour, migração 6: exclusão de conta pelo próprio usuário (exigência da
-- App Store e da Google Play, e direito do titular na LGPD).
--
-- Fluxo (Server Action deleteAccount):
--   1. prepare_account_deletion(): confere se pode excluir, marca a conta e
--      devolve a lista de arquivos do usuário no Storage;
--   2. o app apaga esses arquivos pela API do Storage (as políticas abaixo só
--      liberam o DELETE para contas marcadas);
--   3. delete_my_account(): apaga o usuário; o resto cai em cascata.

alter table public.profiles add column deleting_at timestamptz;

-- Referências que travariam a exclusão.
alter table public.verifications drop constraint verifications_reviewed_by_fkey,
  add constraint verifications_reviewed_by_fkey foreign key (reviewed_by) references public.profiles (id) on delete set null;
alter table public.walks drop constraint walks_cancelled_by_fkey,
  add constraint walks_cancelled_by_fkey foreign key (cancelled_by) references public.profiles (id) on delete set null;

-- Avaliação apagada (ex.: tutor excluiu a conta) recalcula a nota do passeador.
create or replace function public.on_review_deleted()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.walker_profiles w
     set rating_count = s.n, rating_avg = coalesce(s.avg, 0)
    from (
      select count(*) as n,
             round(avg((punctuality + care + communication + route_score) / 4.0), 2) as avg
        from public.reviews where walker_id = old.walker_id
    ) s
   where w.id = old.walker_id;
  return old;
end $$;

create trigger review_deleted after delete on public.reviews
  for each row execute function public.on_review_deleted();

-- Passo 1.
create or replace function public.prepare_account_deletion()
returns table (bucket text, path text)
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'faça login para excluir a conta';
  end if;
  if exists (
    select 1 from public.walks w
     where (w.tutor_id = v_uid or w.walker_id = v_uid)
       and w.status = 'aceito'
       and w.finished_at is null
       and w.scheduled_at > now() - interval '12 hours'
  ) then
    raise exception 'você tem passeio confirmado. Cancele ou conclua o passeio antes de excluir a conta';
  end if;

  update public.profiles set deleting_at = now() where id = v_uid;

  return query
    select o.bucket_id::text, o.name::text
      from storage.objects o
     where o.bucket_id in ('avatares', 'verificacoes', 'passeios')
       and (storage.foldername(o.name))[1] = v_uid::text
    union
    select o.bucket_id::text, o.name::text
      from storage.objects o
      join public.walks w on o.name in (w.start_photo_path, w.end_photo_path)
     where o.bucket_id = 'passeios' and w.tutor_id = v_uid;
end $$;

-- Passo 3.
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'faça login para excluir a conta';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and deleting_at is not null) then
    raise exception 'exclusão não iniciada';
  end if;
  delete from auth.users where id = v_uid;
end $$;

revoke all on function public.prepare_account_deletion() from public, anon;
revoke all on function public.delete_my_account() from public, anon;
revoke all on function public.on_review_deleted() from public, anon, authenticated;
grant execute on function public.prepare_account_deletion() to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- Storage: apagar exige SELECT e DELETE. Só para contas em exclusão.
create or replace function public.is_deleting()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and deleting_at is not null);
$$;
revoke all on function public.is_deleting() from public, anon;
grant execute on function public.is_deleting() to authenticated;

create policy "avatar: dono lê" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "conta em exclusão apaga seus arquivos" on storage.objects
  for delete to authenticated
  using (
    public.is_deleting() and (
      (bucket_id in ('avatares', 'verificacoes', 'passeios') and (storage.foldername(name))[1] = auth.uid()::text)
      or (
        bucket_id = 'passeios' and exists (
          select 1 from public.walks w
           where w.tutor_id = auth.uid()
             and (w.start_photo_path = storage.objects.name or w.end_photo_path = storage.objects.name)
        )
      )
    )
  );

-- ===== 20261226000000_notificacoes.sql =====
-- DogTour, migração 7: notificações push no app (Android e iPhone).
--
-- Como funciona:
--   1. o app registra o aparelho (register_push_token) depois que a pessoa permite;
--   2. gatilhos em walks e walker_profiles montam o aviso (título, texto, link)
--      e chamam a Edge Function "push" via pg_net, que entrega pelo Firebase
--      (Android) ou pela Apple (iPhone);
--   3. sem configuração (segredos push_url e push_secret no Vault), nada é
--      enviado e nada quebra: aviso nunca impede um passeio de ser gravado.

create extension if not exists pg_net;

create table public.push_tokens (
  token text primary key check (char_length(token) between 10 and 4096),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('android', 'ios')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
create policy "push: dono vê" on public.push_tokens for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on public.push_tokens from anon, authenticated;
grant delete on public.push_tokens to authenticated;
create policy "push: dono apaga" on public.push_tokens for delete to authenticated using (user_id = auth.uid());

-- Registra (ou passa para a pessoa logada) o aparelho. Um aparelho troca de
-- dono quando alguém sai e outra pessoa entra no mesmo celular.
create or replace function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'faça login para ativar as notificações';
  end if;
  if p_platform not in ('android', 'ios') then
    raise exception 'plataforma inválida';
  end if;
  insert into public.push_tokens (token, user_id, platform)
  values (p_token, auth.uid(), p_platform)
  on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
  -- no máximo 5 aparelhos por pessoa: os mais antigos saem
  delete from public.push_tokens
   where user_id = auth.uid()
     and token not in (select token from public.push_tokens where user_id = auth.uid() order by updated_at desc limit 5);
end $$;
revoke all on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

-- Envia um aviso para todos os aparelhos de uma pessoa. Nunca dá erro.
create or replace function public.notify_user(p_user uuid, p_title text, p_body text, p_url text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_tokens jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('token', token, 'platform', platform)), '[]')
    into v_tokens from public.push_tokens where user_id = p_user;
  if jsonb_array_length(v_tokens) = 0 then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('tokens', v_tokens, 'title', p_title, 'body', p_body, 'url', p_url),
    headers := jsonb_build_object('content-type', 'application/json', 'x-push-secret', v_secret),
    timeout_milliseconds := 5000
  );
exception when others then
  raise warning 'DogTour: aviso não enviado para %: %', p_user, sqlerrm;
end $$;
revoke all on function public.notify_user(uuid, text, text, text) from public, anon, authenticated;

create or replace function public.fmt_when(p_at timestamptz)
returns text
language sql immutable set search_path = ''
as $$
  select to_char(p_at at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24:MI');
$$;

-- Avisos do passeio.
create or replace function public.on_walk_notify()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_pet text;
  v_tutor text;
  v_walker text;
  v_when text := public.fmt_when(new.scheduled_at);
  v_link text := '/passeios/' || new.id;
  v_other uuid;
  v_who text;
begin
  select p.name into v_pet from public.pets p where p.id = new.pet_id;
  select split_part(full_name, ' ', 1) into v_tutor from public.profiles where id = new.tutor_id;
  select split_part(full_name, ' ', 1) into v_walker from public.profiles where id = new.walker_id;

  if tg_op = 'INSERT' then
    if new.status = 'pendente' then
      perform public.notify_user(new.walker_id,
        case when new.kind = 'apresentacao' then 'Novo pedido de apresentação' else 'Novo pedido de passeio' end,
        v_tutor || ' pediu ' || case when new.kind = 'apresentacao' then 'uma apresentação' else 'um passeio' end || ' com ' || v_pet || ' em ' || v_when || '. Responda no app.',
        v_link);
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'aceito' then
      perform public.notify_user(new.tutor_id, 'Passeio confirmado',
        v_walker || ' aceitou o passeio com ' || v_pet || ' em ' || v_when || '.', v_link);
    elsif new.status = 'recusado' then
      perform public.notify_user(new.tutor_id, 'Pedido recusado',
        v_walker || ' não pode em ' || v_when || '. Que tal buscar outro horário ou passeador?', v_link);
    elsif new.status = 'cancelado' then
      v_other := case when new.cancelled_by = new.tutor_id then new.walker_id else new.tutor_id end;
      v_who := case when new.cancelled_by = new.tutor_id then v_tutor else v_walker end;
      perform public.notify_user(v_other, 'Passeio cancelado',
        v_who || ' cancelou o passeio de ' || v_when
          || coalesce('. Motivo: ' || nullif(new.cancel_reason, ''), '') || '.', v_link);
    elsif new.status = 'concluido' and new.kind = 'passeio' then
      perform public.notify_user(new.tutor_id, 'Passeio concluído',
        v_pet || ' voltou! Veja as fotos e o resumo e avalie ' || v_walker || '.', v_link);
    end if;
  elsif new.started_at is not null and old.started_at is null then
    perform public.notify_user(new.tutor_id, 'O passeio começou',
      v_walker || ' saiu com ' || v_pet || '. Veja a foto de início.', v_link);
  end if;
  return new;
end $$;
revoke all on function public.on_walk_notify() from public, anon, authenticated;

create trigger walk_notify after insert or update on public.walks
  for each row execute function public.on_walk_notify();

-- Aviso do resultado da verificação para o passeador.
create or replace function public.on_verification_notify()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.verification is distinct from old.verification then
    if new.verification = 'aprovado' then
      perform public.notify_user(new.id, 'Você foi aprovado!',
        'Seu perfil já aparece para os tutores do seu bairro. Mantenha a agenda em dia.', '/inicio');
    elsif new.verification = 'recusado' then
      perform public.notify_user(new.id, 'Verificação recusada',
        'Veja o motivo e envie os documentos de novo.', '/verificacao');
    end if;
  end if;
  return new;
end $$;
revoke all on function public.on_verification_notify() from public, anon, authenticated;

create trigger verification_notify after update of verification on public.walker_profiles
  for each row execute function public.on_verification_notify();

