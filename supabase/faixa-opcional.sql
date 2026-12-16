-- =====================================================================
-- Anuncia Aí — a faixa "Feito com Anuncia Aí" (QR code) fica DESLIGADA nas artes de todos.
-- Quem quiser ajudar a divulgar liga a caixa em Minha marca. Rode uma vez no SQL Editor do projeto anuncia-ai.
-- Sem este SQL as artes já saem sem a faixa; só a caixa de ligar a faixa precisa dele.
-- =====================================================================
alter table public.empresas add column if not exists mostrar_faixa boolean not null default false;
-- se a versão anterior deste arquivo já foi rodada (padrão "ligada"), corrige para "desligada" para todos
alter table public.empresas alter column mostrar_faixa set default false;
update public.empresas set mostrar_faixa = false where mostrar_faixa is distinct from false;

create or replace function public.definir_faixa(p boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.empresas set mostrar_faixa = coalesce(p, false) where dono = auth.uid();
  return coalesce(p, false);
end $$;

revoke execute on function public.definir_faixa(boolean) from public, anon;
grant execute on function public.definir_faixa(boolean) to authenticated;
