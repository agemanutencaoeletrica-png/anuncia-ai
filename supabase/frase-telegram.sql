-- =====================================================================
-- Anuncia Aí — FRASE DO DIA automática no Telegram (rode uma vez no SQL Editor).
-- Acrescenta à rotina diária (telegram_rotina) a opção de mandar, todo dia, uma frase em texto
-- ~30 segundos antes da arte do dia, no mesmo horário da rotina (Brasília).
-- Pré-requisito: supabase/biblioteca-telegram.sql já rodado. Depois, cole de novo o código de
-- supabase/functions/telegram-agenda/index.ts na função do agendamento e faça Deploy.
-- =====================================================================
alter table public.telegram_rotina
  add column if not exists frase_ativa      boolean not null default false,
  add column if not exists frase_tema       text    not null default 'ramo',
  add column if not exists frase_ultimo_dia date,          -- servidor
  add column if not exists frase_status     text,          -- servidor
  add column if not exists frase_ultima     text,          -- servidor
  add column if not exists frase_ultimo_em  timestamptz;   -- servidor

alter table public.telegram_rotina drop constraint if exists telegram_rotina_frase_tema_ck;
alter table public.telegram_rotina add constraint telegram_rotina_frase_tema_ck
  check (frase_tema in ('ramo','motivacional','prosperidade','fe','gratidao','trabalho','clientes','segunda','familia'));

-- a empresa só mexe em ligar/desligar e no tema; o histórico é do servidor
grant insert (frase_ativa, frase_tema) on public.telegram_rotina to authenticated;
grant update (frase_ativa, frase_tema) on public.telegram_rotina to authenticated;
