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
