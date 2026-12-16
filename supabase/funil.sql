-- =====================================================================
-- Anuncia Aí — FUNIL: conta visitas e cliques ANTES do cadastro
-- (rode uma vez no SQL Editor do projeto anuncia-ai).
-- Guarda SÓ contagens por dia, evento e origem do link (ex.: "instagram", "meta").
-- Não guarda IP, nome, e-mail, telefone nem identificador de pessoa/aparelho.
-- Sem este SQL o app e o painel funcionam normal (a aba Funil só não mostra
-- visitas e cliques).
-- =====================================================================
create table if not exists public.funil_eventos (
  dia    date    not null,
  evento text    not null,
  origem text    not null default '',
  qtd    integer not null default 0,
  primary key (dia, evento, origem)
);
alter table public.funil_eventos enable row level security;

-- só o dono lê; ninguém escreve direto (só pela função abaixo)
drop policy if exists funil_le on public.funil_eventos;
create policy funil_le on public.funil_eventos for select to authenticated using (public.eh_admin());

create or replace function public.registrar_evento(p_evento text, p_origem text default '') returns void
language plpgsql volatile security definer set search_path = public as $$
declare o text := left(regexp_replace(lower(coalesce(p_origem, '')), '[^a-z0-9_.-]', '', 'g'), 30);
begin
  -- lista fechada de eventos: qualquer outro nome é ignorado
  if p_evento not in ('vendas_visita', 'vendas_demo_clique', 'vendas_testar_clique', 'demo_aberto', 'demo_arte', 'app_visita', 'cadastro_ok') then return; end if;
  insert into public.funil_eventos (dia, evento, origem, qtd)
  values ((now() at time zone 'America/Sao_Paulo')::date, p_evento, o, 1)
  on conflict (dia, evento, origem) do update set qtd = public.funil_eventos.qtd + 1;
end $$;

revoke execute on function public.registrar_evento(text, text) from public;
grant execute on function public.registrar_evento(text, text) to anon, authenticated;
