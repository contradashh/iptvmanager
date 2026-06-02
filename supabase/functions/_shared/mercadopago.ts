/**
 * Mercado Pago — Checkout Pro (preferência de pagamento).
 *
 * Variáveis:
 *   MERCADOPAGO_ACCESS_TOKEN  — token de produção ou teste
 *   SUPABASE_URL              — para notification_url do webhook
 */

const MP_API = "https://api.mercadopago.com"

export interface CobrancaParaPagamento {
  id: string
  valor: number
  competencia: string
  data_vencimento: string
  nome_plano?: string
  cliente_nome?: string
}

export interface PreferenciaResultado {
  preference_id: string
  link_pagamento: string
}

function competenciaLabel(competencia: string): string {
  const d = new Date(competencia + "T12:00:00")
  return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
}

export async function criarPreferenciaMercadoPago(
  cobranca: CobrancaParaPagamento,
): Promise<{ ok: true; data: PreferenciaResultado } | { ok: false; erro: string }> {
  const accessToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN")
  if (!accessToken) {
    return { ok: false, erro: "MERCADOPAGO_ACCESS_TOKEN não configurado" }
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.replace(/\/$/, "")
  const notificationUrl = supabaseUrl
    ? `${supabaseUrl}/functions/v1/mercadopago-webhook`
    : undefined

  const titulo = cobranca.nome_plano
    ? `IPTV ${cobranca.nome_plano} — ${competenciaLabel(cobranca.competencia)}`
    : `Cobrança IPTV — ${competenciaLabel(cobranca.competencia)}`

  const body: Record<string, unknown> = {
    items: [
      {
        id: cobranca.id,
        title: titulo.slice(0, 256),
        description: cobranca.cliente_nome
          ? `Cliente: ${cobranca.cliente_nome}`
          : `Vencimento: ${cobranca.data_vencimento}`,
        quantity: 1,
        unit_price: Number(cobranca.valor),
        currency_id: "BRL",
      },
    ],
    external_reference: cobranca.id,
    statement_descriptor: "IPTV MANAGER",
    expires: true,
    expiration_date_to: `${cobranca.data_vencimento}T23:59:59.000-03:00`,
  }

  if (notificationUrl) {
    body.notification_url = notificationUrl
  }

  const response = await fetch(`${MP_API}/checkout/preferences`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const errBody = await response.text()
    return { ok: false, erro: `Mercado Pago ${response.status}: ${errBody}` }
  }

  const data = await response.json()
  const link =
    Deno.env.get("MERCADOPAGO_SANDBOX") === "true"
      ? (data.sandbox_init_point as string)
      : ((data.init_point as string) ?? (data.sandbox_init_point as string))

  if (!data.id || !link) {
    return { ok: false, erro: "Resposta do Mercado Pago sem id ou link de pagamento" }
  }

  return {
    ok: true,
    data: {
      preference_id: data.id as string,
      link_pagamento: link,
    },
  }
}

export interface PagamentoMp {
  id: number
  status: string
  external_reference: string | null
}

export async function buscarPagamentoMercadoPago(
  paymentId: string,
): Promise<{ ok: true; data: PagamentoMp } | { ok: false; erro: string }> {
  const accessToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN")
  if (!accessToken) {
    return { ok: false, erro: "MERCADOPAGO_ACCESS_TOKEN não configurado" }
  }

  const response = await fetch(`${MP_API}/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!response.ok) {
    const errBody = await response.text()
    return { ok: false, erro: `Mercado Pago ${response.status}: ${errBody}` }
  }

  const data = await response.json()
  return {
    ok: true,
    data: {
      id: data.id,
      status: data.status,
      external_reference: data.external_reference ?? null,
    },
  }
}
