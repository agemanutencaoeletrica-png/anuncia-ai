-- =====================================================================
-- ANUNCIA AÍ — avisa o dono no Telegram quando entra cliente novo.
-- Rode DEPOIS de criar a função "aviso-cliente-novo" e os 2 segredos
-- (DONO_TELEGRAM_TOKEN e DONO_TELEGRAM_CHAT_ID) no Supabase.
--
-- Antes de rodar, troque:
--   SEU-PROJETO   -> o código do seu projeto (ex.: https://abcdxyz.supabase.co => abcdxyz)
--   SEU-SEGREDO   -> o mesmo valor do CRON_SECRET das outras funções
--
-- Roda a cada 5 minutos. Cada cliente é avisado uma vez só.
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('anuncia-aviso-cliente-novo')
where exists (select 1 from cron.job where jobname = 'anuncia-aviso-cliente-novo');

select cron.schedule(
  'anuncia-aviso-cliente-novo',
  '*/5 * * * *',
  $$
  select net.http_post(
    url     := 'https://SEU-PROJETO.supabase.co/functions/v1/aviso-cliente-novo',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer SEU-SEGREDO'),
    body    := '{}'::jsonb
  );
  $$
);

-- Para conferir: select jobname, schedule, active from cron.job;
-- Últimas execuções: select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
