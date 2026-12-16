-- =====================================================================
-- Anuncia Aí — lembrete por e-mail para o cliente postar (funciona com o app fechado).
-- Rode uma vez no SQL Editor do projeto anuncia-ai (pode rodar de novo sem problema).
-- Guarda a data da última arte criada e se o cliente quer receber o lembrete.
-- Só funciona junto com a função "lembrete-postar" e o agendamento (agendar-lembrete-postar.sql).
-- =====================================================================
alter table public.empresas add column if not exists ultima_arte_em  timestamptz;
alter table public.empresas add column if not exists aceita_lembretes boolean not null default true;

-- o app chama ao abrir (p_arte = false) e ao baixar/postar uma arte (p_arte = true); agora também guarda a data da ÚLTIMA arte
create or replace function public.registrar_uso(p_arte boolean default false) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.empresas
     set ultimo_uso_em = case when p_arte or ultimo_uso_em is null or ultimo_uso_em < now() - interval '1 hour' then now() else ultimo_uso_em end,
         primeira_arte_em = case when p_arte and primeira_arte_em is null then now() else primeira_arte_em end,
         ultima_arte_em = case when p_arte then now() else ultima_arte_em end
   where dono = auth.uid();
end $$;
revoke execute on function public.registrar_uso(boolean) from public, anon;
grant execute on function public.registrar_uso(boolean) to authenticated;

-- o cliente liga/desliga o lembrete em Minha marca
create or replace function public.definir_lembretes(p boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.empresas set aceita_lembretes = coalesce(p, true) where dono = auth.uid();
  return coalesce(p, true);
end $$;
revoke execute on function public.definir_lembretes(boolean) from public, anon;
grant execute on function public.definir_lembretes(boolean) to authenticated;
