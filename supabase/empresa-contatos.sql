-- Anuncia Aí: horário de atendimento + endereço no perfil da empresa (opcionais)
alter table public.empresas add column if not exists horario text;
alter table public.empresas add column if not exists endereco text;

create or replace function public.salvar_perfil(p jsonb) returns public.empresas
language plpgsql volatile security definer set search_path = public as $$
declare e public.empresas;
begin
  update public.empresas set
    nome      = coalesce(nullif(left(trim(p ->> 'nome'), 120), ''), nome),
    ramo      = left(p ->> 'ramo', 60),
    cidade    = left(p ->> 'cidade', 80),
    whatsapp  = left(p ->> 'whatsapp', 30),
    instagram = left(p ->> 'instagram', 60),
    site      = left(p ->> 'site', 120),
    -- só mudam se vierem no pedido (o endereço também é editado na aba Comunidade)
    endereco  = case when p ? 'endereco' then nullif(left(trim(coalesce(p ->> 'endereco', '')), 200), '') else endereco end,
    horario   = case when p ? 'horario'  then nullif(left(trim(coalesce(p ->> 'horario', '')), 80), '')  else horario  end,
    cor1      = coalesce(substring(p ->> 'cor1' from '^#[0-9a-fA-F]{6}$'), cor1),
    cor2      = coalesce(substring(p ->> 'cor2' from '^#[0-9a-fA-F]{6}$'), cor2),
    logo      = case when p ? 'logo' then nullif(p ->> 'logo', '') else logo end,
    aceita_whatsapp = coalesce((p ->> 'aceita_whatsapp')::boolean, aceita_whatsapp)
  where dono = auth.uid()
  returning * into e;
  if not found then raise exception 'Empresa não encontrada.'; end if;
  if e.logo is not null and (split_part(e.logo, '/', 1) <> e.id::text or e.logo like '%..%') then
    raise exception 'Logo inválido.';
  end if;
  return e;
end $$;

-- Ramos digitados pelos clientes: viram sugestão para os outros quando 2 ou mais empresas diferentes usam o mesmo
-- (evita nome de empresa ou texto solto aparecer para todos). O dono pode esconder um: update public.ramos_sugeridos set oculto = true where nome ilike '%...%';
create table if not exists public.ramos_sugeridos (
  chave    text primary key,
  nome     text not null,
  empresas uuid[] not null default '{}',
  oculto   boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table public.ramos_sugeridos enable row level security;   -- sem política: só as funções abaixo mexem

create or replace function public.registrar_ramo(p_nome text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v_nome text := left(regexp_replace(trim(coalesce(p_nome, '')), '\s+', ' ', 'g'), 60); v_chave text; v_emp uuid;
begin
  if char_length(v_nome) < 3 then return; end if;
  select id into v_emp from public.empresas where dono = auth.uid();
  if v_emp is null then return; end if;
  v_chave := lower(translate(v_nome, 'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ', 'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'));
  insert into public.ramos_sugeridos (chave, nome, empresas) values (v_chave, v_nome, array[v_emp])
  on conflict (chave) do update set empresas = case when v_emp = any (ramos_sugeridos.empresas) then ramos_sugeridos.empresas else array_append(ramos_sugeridos.empresas, v_emp) end;
end $$;

create or replace function public.listar_ramos() returns setof text
language sql stable security definer set search_path = public as $$
  select nome from public.ramos_sugeridos where not oculto and cardinality(empresas) >= 2 order by nome limit 200;
$$;

revoke execute on function public.registrar_ramo(text) from public, anon;
revoke execute on function public.listar_ramos() from public, anon;
grant execute on function public.registrar_ramo(text) to authenticated;
grant execute on function public.listar_ramos() to authenticated;
