-- =====================================================================
-- Anuncia Aí — GRUPOS EXTRAS na publicação diária (rode uma vez no SQL Editor).
-- A frase do dia e a arte do dia, além do canal, também vão para até 3 grupos/canais
-- (ex.: @anunciaai_bh). O robô do Telegram precisa estar dentro de cada grupo.
-- Pré-requisito: biblioteca-telegram.sql e frase-telegram.sql já rodados.
-- Depois, cole de novo o código de supabase/functions/telegram-agenda/index.ts e faça Deploy.
-- =====================================================================
alter table public.telegram_rotina add column if not exists canais_extra text[] not null default '{}';
alter table public.telegram_rotina drop constraint if exists telegram_rotina_canais_extra_ck;
alter table public.telegram_rotina add constraint telegram_rotina_canais_extra_ck check (cardinality(canais_extra) <= 3);
grant insert (canais_extra) on public.telegram_rotina to authenticated;
grant update (canais_extra) on public.telegram_rotina to authenticated;
