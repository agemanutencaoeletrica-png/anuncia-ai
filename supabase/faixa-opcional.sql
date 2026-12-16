-- =====================================================================
-- Anuncia Aí — cliente que assina pode tirar a faixa "Feito com Anuncia Aí" (QR code) das artes.
-- Rode uma vez no SQL Editor do projeto anuncia-ai. Sem ele, a caixa em Minha marca avisa que falta rodar
-- e a faixa continua em todas as artes (como hoje). No teste grátis a faixa não pode ser tirada.
-- =====================================================================
alter table public.empresas add column if not exists mostrar_faixa boolean not null default true;

create or replace function public.definir_faixa(p boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare v_status text;
begin
  select status into v_status from public.empresas where dono = auth.uid();
  if v_status is null then raise exception 'empresa não encontrada'; end if;
  if p is false and v_status <> 'ativa' then raise exception 'Só quem assina um plano pode tirar a faixa.'; end if;
  update public.empresas set mostrar_faixa = coalesce(p, true) where dono = auth.uid();
  return coalesce(p, true);
end $$;

revoke execute on function public.definir_faixa(boolean) from public, anon;
grant execute on function public.definir_faixa(boolean) to authenticated;
