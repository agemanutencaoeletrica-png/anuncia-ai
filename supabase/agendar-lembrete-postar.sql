-- =====================================================================
-- ANUNCIA AÍ — agenda o lembrete diário por e-mail ("lembrete-postar").
-- Rode DEPOIS de rodar lembrete-email.sql e criar a função "lembrete-postar" (Verify JWT desligado).
-- Usa os segredos que já existem: BREVO_API_KEY, EMAIL_FROM, APP_URL, CRON_SECRET.
--
-- Antes de rodar, troque:
--   SEU-PROJETO   -> o código do seu projeto (ex.: https://abcdxyz.supabase.co => abcdxyz)
--   SEU-SEGREDO   -> o mesmo valor do CRON_SECRET das outras funções
--
-- Roda todo dia às 12:00 UTC (09:00 em Brasília).
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('anuncia-lembrete-postar')
where exists (select 1 from cron.job where jobname = 'anuncia-lembrete-postar');

select cron.schedule(
  'anuncia-lembrete-postar',
  '0 12 * * *',
  $$
  select net.http_post(
    url     := 'https://SEU-PROJETO.supabase.co/functions/v1/lembrete-postar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer SEU-SEGREDO'),
    body    := '{}'::jsonb
  );
  $$
);

-- Para conferir: select jobname, schedule, active from cron.job;
-- Últimas execuções: select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
