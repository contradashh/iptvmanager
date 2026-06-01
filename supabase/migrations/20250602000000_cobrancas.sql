-- Assinatura única por cliente + cobranças mensais

create type public.assinatura_status as enum ('ativa', 'cancelada', 'suspensa');

-- ---------------------------------------------------------------------------
-- Cobranças (faturas mensais da assinatura)
-- ---------------------------------------------------------------------------
create table public.cobrancas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  assinatura_id uuid not null references public.iptv_assinaturas (id) on delete cascade,
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  competencia date not null,
  data_vencimento date not null,
  valor numeric(10, 2) not null check (valor >= 0),
  status_pagamento public.status_pagamento not null default 'Pendente',
  pago_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assinatura_id, competencia)
);

create index cobrancas_assinatura_id_idx on public.cobrancas (assinatura_id);
create index cobrancas_vencimento_idx on public.cobrancas (data_vencimento);
create index cobrancas_status_idx on public.cobrancas (status_pagamento);

create trigger cobrancas_updated_at
  before update on public.cobrancas
  for each row execute function public.handle_updated_at();

create or replace function public.sync_cobranca_status()
returns trigger
language plpgsql
as $$
begin
  if new.status_pagamento = 'Pago' then
    if new.pago_em is null then
      new.pago_em := now();
    end if;
    return new;
  end if;

  new.pago_em := null;

  if new.data_vencimento < current_date then
    new.status_pagamento := 'Vencido';
  elsif new.status_pagamento = 'Vencido' and new.data_vencimento >= current_date then
    new.status_pagamento := 'Pendente';
  end if;

  return new;
end;
$$;

create trigger cobrancas_sync_status
  before insert or update on public.cobrancas
  for each row execute function public.sync_cobranca_status();

-- ---------------------------------------------------------------------------
-- Ajustes em iptv_assinaturas (contrato recorrente)
-- ---------------------------------------------------------------------------
alter table public.iptv_assinaturas
  add column if not exists dia_vencimento int,
  add column if not exists data_inicio date,
  add column if not exists status_assinatura public.assinatura_status default 'ativa';

-- Migra dados legados (quando existirem colunas antigas)
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'iptv_assinaturas'
      and column_name = 'data_vencimento'
  ) then
    update public.iptv_assinaturas
    set
      dia_vencimento = coalesce(dia_vencimento, extract(day from data_vencimento)::int),
      data_inicio = coalesce(data_inicio, data_vencimento)
    where dia_vencimento is null or data_inicio is null;

    insert into public.cobrancas (
      user_id,
      assinatura_id,
      cliente_id,
      competencia,
      data_vencimento,
      valor,
      status_pagamento
    )
    select
      a.user_id,
      a.id,
      a.cliente_id,
      date_trunc('month', a.data_vencimento)::date,
      a.data_vencimento,
      a.valor,
      a.status_pagamento
    from public.iptv_assinaturas a
    where not exists (
      select 1 from public.cobrancas c
      where c.assinatura_id = a.id
        and c.competencia = date_trunc('month', a.data_vencimento)::date
    );

    alter table public.iptv_assinaturas drop column data_vencimento;
    alter table public.iptv_assinaturas drop column status_pagamento;
  end if;
end $$;

alter table public.iptv_assinaturas
  alter column dia_vencimento set not null,
  alter column data_inicio set not null;

alter table public.iptv_assinaturas
  drop constraint if exists iptv_assinaturas_dia_vencimento_check;

alter table public.iptv_assinaturas
  add constraint iptv_assinaturas_dia_vencimento_check
  check (dia_vencimento between 1 and 31);

create unique index if not exists iptv_assinaturas_cliente_unique
  on public.iptv_assinaturas (cliente_id);

drop trigger if exists iptv_assinaturas_sync_status on public.iptv_assinaturas;
drop function if exists public.sync_status_pagamento();

-- ---------------------------------------------------------------------------
-- WhatsApp: referência opcional à cobrança
-- ---------------------------------------------------------------------------
alter table public.whatsapp_notificacoes
  add column if not exists cobranca_id uuid references public.cobrancas (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Views
-- ---------------------------------------------------------------------------
drop view if exists public.v_assinaturas_com_cliente;

create or replace view public.v_assinaturas_com_cliente
with (security_invoker = true)
as
select
  a.id,
  a.user_id,
  a.cliente_id,
  a.nome_plano,
  a.credencial_usuario,
  a.credencial_senha,
  a.credencial_url,
  a.valor,
  a.dia_vencimento,
  a.data_inicio,
  a.status_assinatura,
  a.created_at,
  a.updated_at,
  c.nome as cliente_nome,
  c.whatsapp_ddi,
  c.whatsapp_ddd,
  c.whatsapp_numero,
  c.status as cliente_status,
  prox.id as proxima_cobranca_id,
  prox.data_vencimento,
  prox.competencia as proxima_competencia,
  prox.status_pagamento,
  prox.valor as proxima_cobranca_valor,
  (prox.data_vencimento - current_date) as dias_para_vencimento,
  (
    select count(*)::int
    from public.cobrancas cb
    where cb.assinatura_id = a.id and cb.status_pagamento <> 'Pago'
  ) as cobrancas_em_aberto
from public.iptv_assinaturas a
inner join public.clientes c on c.id = a.cliente_id
left join lateral (
  select cb.*
  from public.cobrancas cb
  where cb.assinatura_id = a.id
  order by
    case when cb.status_pagamento = 'Pago' then 1 else 0 end,
    cb.data_vencimento asc
  limit 1
) prox on true;

create or replace view public.v_cobrancas_com_cliente
with (security_invoker = true)
as
select
  cb.*,
  a.nome_plano,
  a.dia_vencimento,
  a.status_assinatura,
  c.nome as cliente_nome,
  c.whatsapp_ddi,
  c.whatsapp_ddd,
  c.whatsapp_numero
from public.cobrancas cb
inner join public.iptv_assinaturas a on a.id = cb.assinatura_id
inner join public.clientes c on c.id = cb.cliente_id;

-- ---------------------------------------------------------------------------
-- RLS cobranças
-- ---------------------------------------------------------------------------
alter table public.cobrancas enable row level security;

create policy "Usuários gerenciam suas cobranças"
  on public.cobrancas for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
