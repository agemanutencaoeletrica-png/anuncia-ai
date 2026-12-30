-- Anuncia Aí — divulgação no grupo 6 vezes por dia (2 de manhã, 2 à tarde, 2 à noite). Projeto Supabase: anuncia-ai.
-- Rodar DEPOIS de divulgacao-grupo.sql. Guarda qual dos 6 horários já saiu hoje.
alter table public.telegram_rotina
  add column if not exists divulga_slot int;
