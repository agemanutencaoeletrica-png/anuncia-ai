-- Anuncia Aí — artes da Biblioteca 6 vezes por dia no Telegram (2 de manhã, 2 à tarde, 2 à noite). Projeto Supabase: anuncia-ai.
-- Rodar DEPOIS de biblioteca-telegram.sql. Horários (Brasília): 9h, 11h, 14h, 17h, 20h, 22h (1 hora depois de cada divulgação no grupo).
alter table public.telegram_rotina
  add column if not exists artes_6x boolean not null default false,
  add column if not exists arte_slot int;

-- O app grava a opção "6 artes por dia"; as colunas da tabela têm permissão por coluna, então esta também precisa (sem isto dá "permission denied for table telegram_rotina"):
grant insert (artes_6x) on public.telegram_rotina to authenticated;
grant update (artes_6x) on public.telegram_rotina to authenticated;
