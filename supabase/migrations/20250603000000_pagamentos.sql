-- Integração Mercado Pago: link de pagamento por cobrança

alter table public.cobrancas
  add column if not exists mp_preference_id text,
  add column if not exists mp_payment_id text,
  add column if not exists link_pagamento text,
  add column if not exists pago_via text check (pago_via is null or pago_via in ('manual', 'mercadopago'));

create index if not exists cobrancas_mp_preference_id_idx on public.cobrancas (mp_preference_id)
  where mp_preference_id is not null;

create index if not exists cobrancas_mp_payment_id_idx on public.cobrancas (mp_payment_id)
  where mp_payment_id is not null;

comment on column public.cobrancas.mp_preference_id is 'ID da preferência Checkout Pro no Mercado Pago';
comment on column public.cobrancas.mp_payment_id is 'ID do pagamento aprovado no Mercado Pago';
comment on column public.cobrancas.link_pagamento is 'URL init_point para o cliente pagar';
comment on column public.cobrancas.pago_via is 'Origem da baixa: manual ou mercadopago';
