-- =====================================================================
-- Anuncia Aí — CORREÇÃO do agendamento no Telegram (rode uma vez no SQL Editor).
-- Problema: "infinite recursion detected in policy for relation telegram_agenda"
-- (a regra de criar contava a própria tabela). O limite de 30 agendadas passa
-- para um gatilho (trigger), e a regra de criar fica sem consultar a tabela.
-- Pode ser rodado mais de uma vez sem problema.
-- =====================================================================
drop policy if exists tga_cria on public.telegram_agenda;
create policy tga_cria on public.telegram_agenda for insert to authenticated
  with check (
    empresa_id in (select id from public.empresas where dono = auth.uid())
    and status = 'pendente' and erro is null and enviada_em is null
    and publicar_em > now()
  );

create or replace function public.limite_telegram_agenda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.telegram_agenda where empresa_id = new.empresa_id and status = 'pendente') >= 30 then
    raise exception 'Limite de 30 publicações agendadas. Cancele alguma ou espere sair.';
  end if;
  return new;
end $$;
revoke execute on function public.limite_telegram_agenda() from public, anon, authenticated;

drop trigger if exists limite_telegram_agenda on public.telegram_agenda;
create trigger limite_telegram_agenda before insert on public.telegram_agenda
  for each row execute function public.limite_telegram_agenda();
