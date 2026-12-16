-- =====================================================================
-- Anuncia Aí — registra quando o cliente usa o app e quando cria a 1ª arte
-- (rode uma vez no SQL Editor do projeto anuncia-ai).
-- Serve para o painel do dono e o Telegram avisarem "cliente que se cadastrou
-- e nunca criou arte". Só guarda DATAS (nada do conteúdo das artes).
-- Sem este SQL o app e o painel continuam funcionando (só sem esse aviso).
-- =====================================================================
alter table public.empresas add column if not exists primeira_arte_em timestamptz;
alter table public.empresas add column if not exists ultimo_uso_em    timestamptz;

-- o app chama ao abrir (p_arte = false) e ao baixar/postar/compartilhar uma arte (p_arte = true)
create or replace function public.registrar_uso(p_arte boolean default false) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.empresas
     set ultimo_uso_em = case when p_arte or ultimo_uso_em is null or ultimo_uso_em < now() - interval '1 hour' then now() else ultimo_uso_em end,
         primeira_arte_em = case when p_arte and primeira_arte_em is null then now() else primeira_arte_em end
   where dono = auth.uid();
end $$;

revoke execute on function public.registrar_uso(boolean) from public, anon;
grant execute on function public.registrar_uso(boolean) to authenticated;
