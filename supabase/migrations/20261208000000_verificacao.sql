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
