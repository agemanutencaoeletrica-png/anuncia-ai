-- 📣 COMUNICADOS do dono para os clientes (rode uma vez no SQL Editor do Supabase do Anuncia Aí).
-- Cria: o consentimento "aceita_comunicados" (ligado por padrão; o cliente desliga em Minha marca),
-- a tabela "comunicados" (aviso que aparece como faixa dentro do app) e a função para o cliente mudar o consentimento.
-- O envio por e-mail usa a função "comunicado-email" (ver supabase/functions/comunicado-email) e registra na tabela "avisos".

alter table public.empresas add column if not exists aceita_comunicados boolean not null default true;   -- receber novidades e comunicados

create table if not exists public.comunicados (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null check (length(trim(titulo)) between 1 and 120),
  texto     text not null check (length(trim(texto)) between 1 and 1500),
  alvo      text not null default 'todos' check (alvo in ('todos', 'teste', 'ativa', 'bloqueada')),   -- quem vê a faixa no app
  no_app    boolean not null default true,                    -- mostrar como faixa dentro do app
  ate       date,                                             -- a faixa some depois desta data
  criado_em timestamptz not null default now()
);
alter table public.comunicados enable row level security;

-- o dono faz tudo; o cliente (login) só enxerga o que está no ar para o seu tipo de conta
drop policy if exists com_admin on public.comunicados;
create policy com_admin on public.comunicados for all to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists com_le on public.comunicados;
create policy com_le on public.comunicados for select to authenticated using (
  no_app and (ate is null or ate >= current_date)
  and (alvo = 'todos' or alvo = (select e.status from public.empresas e where e.dono = auth.uid() limit 1))
);

-- o cliente liga/desliga o próprio consentimento (não altera mais nada na empresa)
create or replace function public.definir_comunicados(p boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.empresas set aceita_comunicados = coalesce(p, true) where dono = auth.uid();
  return coalesce(p, true);
end $$;
revoke execute on function public.definir_comunicados(boolean) from public, anon;
grant execute on function public.definir_comunicados(boolean) to authenticated;
