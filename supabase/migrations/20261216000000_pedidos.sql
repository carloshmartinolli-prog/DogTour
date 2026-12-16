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
