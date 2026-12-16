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
