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
