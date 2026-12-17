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
