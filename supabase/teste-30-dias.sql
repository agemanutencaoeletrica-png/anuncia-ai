-- CAMPANHA: teste grátis de 30 dias (1 mês) para toda conta nova.
-- Rode uma vez no Supabase (SQL Editor). Só vale para contas criadas DEPOIS; as que já existem não mudam
-- (para elas use "+30 dias" no painel do dono).
alter table public.empresas alter column valido_ate set default now() + interval '30 days';

-- PARA VOLTAR AO NORMAL (7 dias) quando a campanha acabar, rode:
-- alter table public.empresas alter column valido_ate set default now() + interval '7 days';
-- (e peça para eu trocar os textos de "30 dias" para "7 dias" no app, site e termos)

-- A campanha vai até 15/01/2027. Depois dessa data, rode o comando de voltar a 7 dias acima.
