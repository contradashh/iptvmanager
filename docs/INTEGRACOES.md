# Integrações: WhatsApp + Mercado Pago

Este guia configura:

1. **Evolution API** (open source) — envio automático de lembretes no WhatsApp
2. **Mercado Pago** — link de pagamento na mensagem e baixa automática da fatura

## Visão geral do fluxo

```
[Cron diário 09h] → whatsapp-reminder
    → busca cobranças que vencem em 3 dias
    → cria link Mercado Pago (se não existir)
    → envia WhatsApp com link
    → registra em whatsapp_notificacoes

[Cliente paga] → Mercado Pago webhook → mercadopago-webhook
    → cobrança.status_pagamento = 'Pago'
    → pago_via = 'mercadopago'
```

---

## 1. Banco de dados

Execute a migration de pagamentos no Supabase (SQL Editor ou CLI):

```bash
supabase db push
```

Arquivo: `supabase/migrations/20250603000000_pagamentos.sql`

---

## 2. Mercado Pago

### Conta e credenciais

1. Crie uma conta em [mercadopago.com.br](https://www.mercadopago.com.br)
2. Em **Suas integrações** → crie uma aplicação
3. Copie o **Access Token** (use o de **teste** para homologação)

### Secrets no Supabase

Em **Project Settings → Edge Functions → Secrets**:

| Secret | Exemplo |
|--------|---------|
| `MERCADOPAGO_ACCESS_TOKEN` | `APP_USR-...` ou `TEST-...` |
| `MERCADOPAGO_SANDBOX` | `true` (teste) ou omitir (produção) |

### Deploy das functions

```bash
supabase functions deploy create-payment
supabase functions deploy mercadopago-webhook --no-verify-jwt
```

> O webhook **precisa** de `--no-verify-jwt` porque o Mercado Pago não envia JWT do Supabase.

### Webhook no painel Mercado Pago

**Suas integrações** → Webhooks → URL:

```
https://<SEU_PROJETO>.supabase.co/functions/v1/mercadopago-webhook
```

Eventos: **Pagamentos** (`payment`)

A `notification_url` também é enviada automaticamente ao criar cada preferência de pagamento.

### Teste

1. No app, abra uma assinatura → histórico de cobranças → ícone de link (gera Checkout Pro)
2. Pague com [cartões de teste do MP](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/additional-content/test-cards)
3. A cobrança deve mudar para **Pago** com `pago_via = mercadopago`

---

## 3. WhatsApp — Evolution API (gratuito / open source)

A [Evolution API](https://github.com/EvolutionAPI/evolution-api) é self-hosted e usa WhatsApp Web (Baileys). Não há custo por mensagem além do seu servidor.

### Subir a Evolution API (Docker)

```bash
git clone https://github.com/EvolutionAPI/evolution-api.git
cd evolution-api
# Siga o README oficial: docker compose up -d
```

Crie uma **instância**, escaneie o QR Code com o WhatsApp da empresa e anote:

- URL base (ex: `https://evolution.seudominio.com`)
- Nome da instância (ex: `iptv-manager`)
- API Key (configurada no `.env` da Evolution)

### Secrets no Supabase

| Secret | Descrição |
|--------|-----------|
| `WHATSAPP_PROVIDER` | `evolution` (padrão) |
| `WHATSAPP_API_URL` | URL base da Evolution (sem barra no final) |
| `WHATSAPP_API_TOKEN` | API Key da Evolution |
| `WHATSAPP_INSTANCE_ID` | Nome da instância |

Para outro provedor (Z-API, etc.), use `WHATSAPP_PROVIDER=generic` e `WHATSAPP_API_URL` apontando para o endpoint que aceita `{ phone, message }` com header `Authorization: Bearer`.

### Deploy

```bash
supabase functions deploy whatsapp-reminder --no-verify-jwt
```

### Cron (lembrete 3 dias antes)

No **Supabase Dashboard** → **Edge Functions** → `whatsapp-reminder` → **Schedules**:

- Expressão: `0 9 * * *` (todo dia às 09:00 UTC — ajuste o fuso)
- Método: `POST`
- Headers: `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`

Ou via SQL (`pg_cron` + `pg_net`) se habilitado no projeto.

---

## 4. Uso no painel

| Ação | Onde |
|------|------|
| Enviar cobrança manual | Botão **WhatsApp** na tabela de cobranças (abre wa.me com link MP) |
| Copiar / abrir link de pagamento | Coluna **Pagar** (ícones) |
| Baixa manual | Dropdown de status → **Pago** (`pago_via = manual`) |
| Baixa automática | Webhook MP após pagamento aprovado |

---

## 5. Variáveis de ambiente (resumo)

### Edge Functions (Supabase Secrets)

```
MERCADOPAGO_ACCESS_TOKEN=
MERCADOPAGO_SANDBOX=true
WHATSAPP_PROVIDER=evolution
WHATSAPP_API_URL=https://evolution.seudominio.com
WHATSAPP_API_TOKEN=sua-api-key
WHATSAPP_INSTANCE_ID=iptv-manager
```

### Frontend (`.env`)

```
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

---

## Alternativas ao Evolution API

| Opção | Custo | Observação |
|-------|-------|------------|
| **Evolution API** | Grátis (self-host) | Recomendado; já integrado |
| **Meta Cloud API** | Tier gratuito limitado | Requer conta Business verificada |
| **wa.me manual** | Grátis | Já funciona no botão WhatsApp (sem automação) |

---

## Troubleshooting

- **Link de pagamento não gera**: verifique `MERCADOPAGO_ACCESS_TOKEN` e logs da function `create-payment`
- **Webhook não baixa**: confirme deploy com `--no-verify-jwt` e URL no painel MP
- **WhatsApp não envia**: teste `POST /message/sendText/{instance}` na Evolution com curl
- **Lembrete duplicado**: deduplicação por `cobranca_id` + `lembrete_3_dias` no mesmo dia
