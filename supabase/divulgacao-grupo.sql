-- =====================================================================
-- Anuncia Aí — DIVULGAÇÃO DIÁRIA DO APP NO GRUPO (rode uma vez no SQL Editor).
-- Todo dia, no horário escolhido (padrão 12:00, Brasília), manda ao(s) grupo(s) de "Enviar também para o grupo"
-- uma imagem do Anuncia Aí + um texto que muda a cada dia, com o link do app. NUNCA vai para o canal principal.
-- Pré-requisitos: biblioteca-telegram.sql e grupo-extra-telegram.sql já rodados.
-- Depois: cole de novo o código de supabase/functions/telegram-agenda/index.ts na função e faça Deploy.
-- =====================================================================
alter table public.telegram_rotina
  add column if not exists divulga_ativa     boolean not null default false,
  add column if not exists divulga_hora      int     not null default 12,
  add column if not exists divulga_ultimo_dia date,         -- servidor
  add column if not exists divulga_status    text,          -- servidor
  add column if not exists divulga_ultimo_em timestamptz;   -- servidor

alter table public.telegram_rotina drop constraint if exists telegram_rotina_divulga_hora_ck;
alter table public.telegram_rotina add constraint telegram_rotina_divulga_hora_ck check (divulga_hora between 0 and 23);

-- a empresa só mexe em ligar/desligar e no horário; o histórico é do servidor
grant insert (divulga_ativa, divulga_hora) on public.telegram_rotina to authenticated;
grant update (divulga_ativa, divulga_hora) on public.telegram_rotina to authenticated;
