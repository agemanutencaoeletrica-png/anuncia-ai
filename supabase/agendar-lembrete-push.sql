-- =====================================================================
-- ANUNCIA AÍ — agenda o aviso diário no celular ("lembrete-push").
-- Rode DEPOIS de lembrete-push.sql, de criar a função "lembrete-push" (Verify JWT desligado) e dos segredos VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY.
-- Usa o CRON_SECRET que já existe.
--
-- Antes de rodar, troque:
--   SEU-PROJETO   -> o código do seu projeto (ex.: https://abcdxyz.supabase.co => abcdxyz)
--   SEU-SEGREDO   -> o mesmo valor do CRON_SECRET das outras funções
--
-- Roda todo dia às 11:50 UTC (08:50 em Brasília), 10 minutos ANTES do e-mail (12:00 UTC): quem recebeu o aviso no celular não recebe o e-mail do mesmo dia.
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('anuncia-lembrete-push')
where exists (select 1 from cron.job where jobname = 'anuncia-lembrete-push');

select cron.schedule(
  'anuncia-lembrete-push',
  '50 11 * * *',
  $$
  select net.http_post(
    url     := 'https://SEU-PROJETO.supabase.co/functions/v1/lembrete-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer SEU-SEGREDO'),
    body    := '{}'::jsonb
  );
  $$
);

-- Para conferir: select jobname, schedule, active from cron.job;
-- Últimas execuções: select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
