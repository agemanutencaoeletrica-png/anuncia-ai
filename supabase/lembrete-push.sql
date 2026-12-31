-- =====================================================================
-- Anuncia Aí — aviso no CELULAR (push) para o cliente postar, com o app fechado.
-- Rode uma vez no SQL Editor do projeto anuncia-ai (pode rodar de novo sem problema).
-- ANTES: rodar supabase/lembrete-email.sql (cria empresas.ultima_arte_em e aceita_lembretes).
-- Só funciona junto com a função "lembrete-push", os segredos VAPID e o agendamento (agendar-lembrete-push.sql).
-- =====================================================================
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'empresas' and column_name = 'ultima_arte_em') then
    raise exception 'Rode antes o arquivo supabase/lembrete-email.sql';
  end if;
end $$;

-- aparelhos que aceitaram receber aviso (um cliente pode ter vários: celular, notebook)
create table if not exists public.push_aparelhos (
  id         uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  aparelho   text,
  criado_em  timestamptz not null default now()
);
create index if not exists push_aparelhos_emp_idx on public.push_aparelhos (empresa_id);
alter table public.push_aparelhos enable row level security;
-- sem policy: ninguém lê nem grava direto; o cliente usa só as funções abaixo e o servidor usa a chave de serviço
revoke all on public.push_aparelhos from anon, authenticated;

-- o cliente liga o aviso neste aparelho (no máximo 5 aparelhos por empresa: o mais antigo sai)
create or replace function public.registrar_push(p_endpoint text, p_p256dh text, p_auth text, p_aparelho text default null) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare emp uuid;
begin
  select id into emp from public.empresas where dono = auth.uid() limit 1;
  if emp is null then raise exception 'Empresa não encontrada'; end if;
  if coalesce(length(p_endpoint), 0) < 20 or length(p_endpoint) > 1000 or p_endpoint !~ '^https://' or coalesce(length(p_p256dh), 0) < 20 or coalesce(length(p_auth), 0) < 8 then
    raise exception 'Dados do aparelho inválidos';
  end if;
  insert into public.push_aparelhos (empresa_id, endpoint, p256dh, auth, aparelho)
  values (emp, p_endpoint, p_p256dh, p_auth, left(coalesce(p_aparelho, ''), 120))
  -- o mesmo aparelho que entra em outra conta passa a pertencer a ela
  on conflict (endpoint) do update set empresa_id = excluded.empresa_id, p256dh = excluded.p256dh, auth = excluded.auth, aparelho = excluded.aparelho;
  delete from public.push_aparelhos where empresa_id = emp and id not in (select id from public.push_aparelhos where empresa_id = emp order by criado_em desc limit 5);
  return true;
end $$;
revoke execute on function public.registrar_push(text, text, text, text) from public, anon;
grant execute on function public.registrar_push(text, text, text, text) to authenticated;

-- o cliente desliga o aviso neste aparelho (só apaga aparelho da própria empresa)
create or replace function public.remover_push(p_endpoint text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  delete from public.push_aparelhos where endpoint = p_endpoint and empresa_id in (select id from public.empresas where dono = auth.uid());
  return true;
end $$;
revoke execute on function public.remover_push(text) from public, anon;
grant execute on function public.remover_push(text) to authenticated;
