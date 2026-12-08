-- =====================================================================
-- Anuncia Aí — AGENDAR publicações no Telegram (rode uma vez no SQL Editor).
-- O cliente cria a arte no app, escolhe dia e hora; a imagem fica guardada numa
-- pasta PRIVADA e a função "telegram-agenda" (chamada pelo cron) publica na hora.
-- Depois de rodar este arquivo, rode também o supabase/agendar-telegram.sql.
-- =====================================================================
create table if not exists public.telegram_agenda (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references public.empresas (id) on delete cascade,
  publicar_em   timestamptz not null,
  legenda       text not null default '' check (char_length(legenda) <= 4096),
  imagem        text not null,                       -- caminho no bucket "agendadas"
  status        text not null default 'pendente' check (status in ('pendente', 'enviando', 'enviada', 'erro')),
  erro          text,
  enviada_em    timestamptz,
  criado_em     timestamptz not null default now()
);
create index if not exists telegram_agenda_fila on public.telegram_agenda (publicar_em) where status = 'pendente';
create index if not exists telegram_agenda_empresa on public.telegram_agenda (empresa_id, publicar_em desc);
alter table public.telegram_agenda enable row level security;

drop policy if exists tga_le on public.telegram_agenda;
create policy tga_le on public.telegram_agenda for select to authenticated
  using (empresa_id in (select id from public.empresas where dono = auth.uid()));
-- só cria agendamento pendente, no futuro e na própria empresa (o limite de 30 na fila fica no gatilho abaixo:
-- contar a própria tabela dentro da regra causa "infinite recursion")
drop policy if exists tga_cria on public.telegram_agenda;
create policy tga_cria on public.telegram_agenda for insert to authenticated
  with check (
    empresa_id in (select id from public.empresas where dono = auth.uid())
    and status = 'pendente' and erro is null and enviada_em is null
    and publicar_em > now()
  );
create or replace function public.limite_telegram_agenda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.telegram_agenda where empresa_id = new.empresa_id and status = 'pendente') >= 30 then
    raise exception 'Limite de 30 publicações agendadas. Cancele alguma ou espere sair.';
  end if;
  return new;
end $$;
revoke execute on function public.limite_telegram_agenda() from public, anon, authenticated;
drop trigger if exists limite_telegram_agenda on public.telegram_agenda;
create trigger limite_telegram_agenda before insert on public.telegram_agenda
  for each row execute function public.limite_telegram_agenda();
-- só apaga o que ainda não foi enviado (cancelar) ou o histórico já encerrado
drop policy if exists tga_apaga on public.telegram_agenda;
create policy tga_apaga on public.telegram_agenda for delete to authenticated
  using (status <> 'enviando' and empresa_id in (select id from public.empresas where dono = auth.uid()));
revoke all on public.telegram_agenda from anon, authenticated;
grant select, insert, delete on public.telegram_agenda to authenticated;

-- pasta privada com as imagens agendadas (cada empresa só mexe na própria pasta)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('agendadas', 'agendadas', false, 4194304, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 4194304, allowed_mime_types = array['image/jpeg'];
drop policy if exists anuncia_agd_envia on storage.objects;
create policy anuncia_agd_envia on storage.objects for insert to authenticated
  with check (bucket_id = 'agendadas' and (storage.foldername(name))[1] in (select id::text from public.empresas where dono = auth.uid()));
drop policy if exists anuncia_agd_le on storage.objects;
create policy anuncia_agd_le on storage.objects for select to authenticated
  using (bucket_id = 'agendadas' and (storage.foldername(name))[1] in (select id::text from public.empresas where dono = auth.uid()));
drop policy if exists anuncia_agd_apaga on storage.objects;
create policy anuncia_agd_apaga on storage.objects for delete to authenticated
  using (bucket_id = 'agendadas' and (storage.foldername(name))[1] in (select id::text from public.empresas where dono = auth.uid()));
