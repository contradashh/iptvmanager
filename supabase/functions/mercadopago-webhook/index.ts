/**
 * Webhook Mercado Pago — baixa automática da cobrança quando pagamento aprovado.
 *
 * Configure em: Suas integrações → Webhooks → URL:
 *   https://<projeto>.supabase.co/functions/v1/mercadopago-webhook
 * Eventos: payment (pagamentos)
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1"
import { buscarPagamentoMercadoPago } from "../_shared/mercadopago.ts"

Deno.serve(async (req) => {
  if (req.method !== "POST" && req.method !== "GET") {
    return new Response("Method not allowed", { status: 405 })
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  )

  let paymentId: string | null = null

  if (req.method === "GET") {
    const url = new URL(req.url)
    paymentId = url.searchParams.get("data.id") ?? url.searchParams.get("id")
  } else {
    try {
      const body = await req.json()
      if (body.type === "payment" && body.data?.id) {
        paymentId = String(body.data.id)
      } else if (body.topic === "payment" && body.resource) {
        const match = String(body.resource).match(/\/(\d+)$/)
        paymentId = match?.[1] ?? null
      } else if (body.action?.startsWith("payment.") && body.data?.id) {
        paymentId = String(body.data.id)
      }
    } catch {
      return new Response("Invalid body", { status: 400 })
    }
  }

  if (!paymentId) {
    return new Response(JSON.stringify({ ok: true, skipped: "no_payment_id" }), {
      headers: { "Content-Type": "application/json" },
    })
  }

  const pagamento = await buscarPagamentoMercadoPago(paymentId)
  if (!pagamento.ok) {
    console.error("Erro ao buscar pagamento:", pagamento.erro)
    return new Response(JSON.stringify({ error: pagamento.erro }), { status: 502 })
  }

  const { status, external_reference } = pagamento.data

  if (status !== "approved") {
    return new Response(
      JSON.stringify({ ok: true, skipped: "not_approved", status }),
      { headers: { "Content-Type": "application/json" } },
    )
  }

  if (!external_reference) {
    return new Response(
      JSON.stringify({ ok: true, skipped: "no_external_reference" }),
      { headers: { "Content-Type": "application/json" } },
    )
  }

  const cobrancaId = external_reference

  const { data: cobranca, error: fetchError } = await supabase
    .from("cobrancas")
    .select("id, status_pagamento")
    .eq("id", cobrancaId)
    .maybeSingle()

  if (fetchError || !cobranca) {
    console.error("Cobrança não encontrada:", cobrancaId, fetchError)
    return new Response(JSON.stringify({ error: "Cobrança não encontrada" }), { status: 404 })
  }

  if (cobranca.status_pagamento === "Pago") {
    return new Response(
      JSON.stringify({ ok: true, skipped: "already_paid", cobranca_id: cobrancaId }),
      { headers: { "Content-Type": "application/json" } },
    )
  }

  const { error: updateError } = await supabase
    .from("cobrancas")
    .update({
      status_pagamento: "Pago",
      mp_payment_id: String(pagamento.data.id),
      pago_via: "mercadopago",
    })
    .eq("id", cobrancaId)

  if (updateError) {
    console.error("Erro ao atualizar cobrança:", updateError)
    return new Response(JSON.stringify({ error: updateError.message }), { status: 500 })
  }

  return new Response(
    JSON.stringify({
      ok: true,
      cobranca_id: cobrancaId,
      mp_payment_id: pagamento.data.id,
    }),
    { headers: { "Content-Type": "application/json" } },
  )
})
