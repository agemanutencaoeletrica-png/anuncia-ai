-- Anuncia Aí — artes da Biblioteca 6 vezes por dia no Telegram (2 de manhã, 2 à tarde, 2 à noite). Projeto Supabase: anuncia-ai.
-- Rodar DEPOIS de biblioteca-telegram.sql. Horários (Brasília): 9h, 11h, 14h, 17h, 20h, 22h (1 hora depois de cada divulgação no grupo).
alter table public.telegram_rotina
  add column if not exists artes_6x boolean not null default false,
  add column if not exists arte_slot int;
