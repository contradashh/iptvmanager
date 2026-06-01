-- IPTV Manager — schema inicial
-- Execute no SQL Editor do Supabase ou via: supabase db push

-- ---------------------------------------------------------------------------
-- Extensões e tipos
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

create type public.cliente_status as enum ('ativo', 'inativo');
create type public.status_pagamento as enum ('Pago', 'Pendente', 'Vencido');

-- ---------------------------------------------------------------------------
-- Profiles (vinculado ao auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nome, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------------
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nome text not null,
  whatsapp_ddi text not null default '55',
  whatsapp_ddd text not null,
  whatsapp_numero text not null,
  status public.cliente_status not null default 'ativo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clientes_user_id_idx on public.clientes (user_id);
create index clientes_nome_idx on public.clientes using gin (to_tsvector('portuguese', nome));

create trigger clientes_updated_at
  before update on public.clientes
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- Assinaturas IPTV
-- ---------------------------------------------------------------------------
create table public.iptv_assinaturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  nome_plano text not null,
  credencial_usuario text,
  credencial_senha text,
  credencial_url text,
  data_vencimento date not null,
  valor numeric(10, 2) not null check (valor >= 0),
  status_pagamento public.status_pagamento not null default 'Pendente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index iptv_assinaturas_user_id_idx on public.iptv_assinaturas (user_id);
create index iptv_assinaturas_cliente_id_idx on public.iptv_assinaturas (cliente_id);
create index iptv_assinaturas_vencimento_idx on public.iptv_assinaturas (data_vencimento);

create or replace function public.sync_status_pagamento()
returns trigger
language plpgsql
as $$
begin
  if new.status_pagamento = 'Pago' then
    return new;
  end if;

  if new.data_vencimento < current_date then
    new.status_pagamento := 'Vencido';
  elsif new.status_pagamento = 'Vencido' and new.data_vencimento >= current_date then
    new.status_pagamento := 'Pendente';
  end if;

  return new;
end;
$$;

create trigger iptv_assinaturas_sync_status
  before insert or update on public.iptv_assinaturas
  for each row execute function public.sync_status_pagamento();

create trigger iptv_assinaturas_updated_at
  before update on public.iptv_assinaturas
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- Log de notificações WhatsApp
-- ---------------------------------------------------------------------------
create table public.whatsapp_notificacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  assinatura_id uuid not null references public.iptv_assinaturas (id) on delete cascade,
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  tipo text not null check (tipo in ('lembrete_3_dias', 'vencimento', 'manual')),
  status text not null default 'pendente' check (status in ('pendente', 'enviado', 'erro')),
  mensagem text,
  erro_detalhe text,
  enviado_em timestamptz,
  created_at timestamptz not null default now()
);

create index whatsapp_notificacoes_assinatura_idx on public.whatsapp_notificacoes (assinatura_id);

-- ---------------------------------------------------------------------------
-- View: assinaturas com dados do cliente (útil para dashboards)
-- ---------------------------------------------------------------------------
create or replace view public.v_assinaturas_com_cliente
with (security_invoker = true)
as
select
  a.*,
  c.nome as cliente_nome,
  c.whatsapp_ddi,
  c.whatsapp_ddd,
  c.whatsapp_numero,
  c.status as cliente_status,
  (a.data_vencimento - current_date) as dias_para_vencimento
from public.iptv_assinaturas a
inner join public.clientes c on c.id = a.cliente_id;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clientes enable row level security;
alter table public.iptv_assinaturas enable row level security;
alter table public.whatsapp_notificacoes enable row level security;

-- Profiles
create policy "Usuários leem o próprio perfil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Usuários atualizam o próprio perfil"
  on public.profiles for update
  using (auth.uid() = id);

-- Clientes
create policy "Usuários gerenciam seus clientes"
  on public.clientes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Assinaturas
create policy "Usuários gerenciam suas assinaturas"
  on public.iptv_assinaturas for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Notificações
create policy "Usuários gerenciam suas notificações"
  on public.whatsapp_notificacoes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
