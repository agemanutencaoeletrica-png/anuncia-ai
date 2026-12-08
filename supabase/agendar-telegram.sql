-- =====================================================================
-- Anuncia Aí — agenda o cron que publica as artes agendadas (a cada 10 minutos)
-- Rode DEPOIS de criar a função "telegram-agenda" e de rodar agenda-telegram.sql.
-- Troque SEU-PROJETO (código do projeto) e SEU-SEGREDO (o mesmo CRON_SECRET das funções).
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('anuncia-telegram-agenda')
where exists (select 1 from cron.job where jobname = 'anuncia-telegram-agenda');

select cron.schedule(
  'anuncia-telegram-agenda',
  '*/10 * * * *',
  $$
  select net.http_post(
    url     := 'https://SEU-PROJETO.supabase.co/functions/v1/telegram-agenda',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer SEU-SEGREDO'),
    body    := '{}'::jsonb
  );
  $$
);
-- Conferir: select jobname, schedule, active from cron.job;
-- Últimas execuções: select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
