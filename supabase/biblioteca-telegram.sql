-- =====================================================================
-- Anuncia Aí — BIBLIOTECA de artes + publicação ROTATIVA no Telegram (rode uma vez no SQL Editor).
-- A empresa guarda artes prontas (por categoria, cada uma com a sua legenda) e escolhe a hora do dia.
-- A função "telegram-agenda" (a mesma do agendamento, chamada pelo cron a cada 10 min) publica
-- 1 arte por dia: alterna as categorias e, dentro de cada uma, usa a que está há mais tempo sem sair.
-- Pré-requisito: supabase/agenda-telegram.sql e supabase/agendar-telegram.sql já rodados.
-- =====================================================================

-- ---------- artes guardadas ----------
create table if not exists public.telegram_biblioteca (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null references public.empresas (id) on delete cascade,
  categoria         text not null check (char_length(btrim(categoria)) between 1 and 40),
  titulo            text not null default '' check (char_length(titulo) <= 80),
  legenda           text not null default '' check (char_length(legenda) <= 4096),
  imagem            text not null,                       -- caminho no bucket "biblioteca"
  ativa             boolean not null default true,
  ultima_publicacao timestamptz,
  vezes             integer not null default 0,
  criado_em         timestamptz not null default now()
);
create index if not exists telegram_biblioteca_empresa on public.telegram_biblioteca (empresa_id, categoria);
alter table public.telegram_biblioteca enable row level security;

drop policy if exists tgb_le on public.telegram_biblioteca;
create policy tgb_le on public.telegram_biblioteca for select to authenticated
  using (empresa_id in (select id from public.empresas where dono = auth.uid()));
-- cria só na própria empresa, sem histórico de publicação (o limite de 60 fica no gatilho)
drop policy if exists tgb_cria on public.telegram_biblioteca;
create policy tgb_cria on public.telegram_biblioteca for insert to authenticated
  with check (empresa_id in (select id from public.empresas where dono = auth.uid())
    and ultima_publicacao is null and vezes = 0);
drop policy if exists tgb_edita on public.telegram_biblioteca;
create policy tgb_edita on public.telegram_biblioteca for update to authenticated
  using (empresa_id in (select id from public.empresas where dono = auth.uid()))
  with check (empresa_id in (select id from public.empresas where dono = auth.uid()));
drop policy if exists tgb_apaga on public.telegram_biblioteca;
create policy tgb_apaga on public.telegram_biblioteca for delete to authenticated
  using (empresa_id in (select id from public.empresas where dono = auth.uid()));

create or replace function public.limite_telegram_biblioteca() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.telegram_biblioteca where empresa_id = new.empresa_id) >= 60 then
    raise exception 'Limite de 60 artes na biblioteca. Remova alguma para guardar outra.';
  end if;
  return new;
end $$;
revoke execute on function public.limite_telegram_biblioteca() from public, anon, authenticated;
drop trigger if exists limite_telegram_biblioteca on public.telegram_biblioteca;
create trigger limite_telegram_biblioteca before insert on public.telegram_biblioteca
  for each row execute function public.limite_telegram_biblioteca();

revoke all on public.telegram_biblioteca from anon, authenticated;
grant select, insert, delete on public.telegram_biblioteca to authenticated;
-- a empresa só edita estes campos (histórico de publicação é do servidor)
grant update (categoria, titulo, legenda, ativa) on public.telegram_biblioteca to authenticated;

-- ---------- rotina diária (uma linha por empresa) ----------
create table if not exists public.telegram_rotina (
  empresa_id    uuid primary key references public.empresas (id) on delete cascade,
  ativa         boolean not null default false,
  hora          smallint not null default 9 check (hora between 0 and 23),   -- horário de Brasília
  categorias    text[] not null default '{}' check (cardinality(categorias) <= 12),
  proxima       integer not null default 0,              -- posição da próxima categoria (servidor)
  ultimo_dia    date,                                    -- último dia em que a rotina rodou (servidor)
  ultimo_status text,
  ultima_arte   text,
  ultimo_em     timestamptz
);
alter table public.telegram_rotina enable row level security;
drop policy if exists tgr_le on public.telegram_rotina;
create policy tgr_le on public.telegram_rotina for select to authenticated
  using (empresa_id in (select id from public.empresas where dono = auth.uid()));
drop policy if exists tgr_cria on public.telegram_rotina;
create policy tgr_cria on public.telegram_rotina for insert to authenticated
  with check (empresa_id in (select id from public.empresas where dono = auth.uid()));
drop policy if exists tgr_edita on public.telegram_rotina;
create policy tgr_edita on public.telegram_rotina for update to authenticated
  using (empresa_id in (select id from public.empresas where dono = auth.uid()))
  with check (empresa_id in (select id from public.empresas where dono = auth.uid()));
revoke all on public.telegram_rotina from anon, authenticated;
grant select on public.telegram_rotina to authenticated;
grant insert (empresa_id, ativa, hora, categorias) on public.telegram_rotina to authenticated;
grant update (ativa, hora, categorias) on public.telegram_rotina to authenticated;

-- ---------- pasta privada com as imagens da biblioteca ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('biblioteca', 'biblioteca', false, 4194304, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 4194304, allowed_mime_types = array['image/jpeg'];
drop policy if exists anuncia_bib_envia on storage.objects;
create policy anuncia_bib_envia on storage.objects for insert to authenticated
  with check (bucket_id = 'biblioteca' and (storage.foldername(name))[1] in (select id::text from public.empresas where dono = auth.uid()));
drop policy if exists anuncia_bib_le on storage.objects;
create policy anuncia_bib_le on storage.objects for select to authenticated
  using (bucket_id = 'biblioteca' and (storage.foldername(name))[1] in (select id::text from public.empresas where dono = auth.uid()));
drop policy if exists anuncia_bib_apaga on storage.objects;
create policy anuncia_bib_apaga on storage.objects for delete to authenticated
  using (bucket_id = 'biblioteca' and (storage.foldername(name))[1] in (select id::text from public.empresas where dono = auth.uid()));
