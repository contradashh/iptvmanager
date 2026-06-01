/**
 * Edge Function: lembrete automático de cobrança via WhatsApp
 *
 * Agende com pg_cron ou Supabase Dashboard (Cron):
 *   0 9 * * *  → todo dia às 09:00
 *
 * Variáveis de ambiente (Supabase Secrets):
 *   WHATSAPP_API_URL      — ex: https://api.seuprovedor.com/send
 *   WHATSAPP_API_TOKEN    — Bearer token do provedor (Evolution API, Z-API, etc.)
 *   SUPABASE_SERVICE_ROLE_KEY — já disponível no runtime
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1"

const DIAS_ANTECEDENCIA = 3

interface AssinaturaComCliente {
  id: string
  user_id: string
  cliente_id: string
  nome_plano: string
  data_vencimento: string
  valor: number
  status_pagamento: string
  cliente_nome: string
  whatsapp_ddi: string
  whatsapp_ddd: string
  whatsapp_numero: string
}

function montarMensagem(assinatura: AssinaturaComCliente): string {
  const vencimento = new Date(assinatura.data_vencimento).toLocaleDateString("pt-BR")
  return (
    `Olá ${assinatura.cliente_nome}! 👋\n\n` +
    `Lembrete: sua assinatura IPTV *${assinatura.nome_plano}* ` +
    `vence em *${vencimento}*.\n` +
    `Valor: R$ ${Number(assinatura.valor).toFixed(2)}\n\n` +
    `Responda esta mensagem para regularizar o pagamento.`
  )
}

function formatarTelefone(ddi: string, ddd: string, numero: string): string {
  return `${ddi}${ddd}${numero}`.replace(/\D/g, "")
}

async function enviarWhatsAppApi(
  telefone: string,
  mensagem: string,
): Promise<{ ok: boolean; erro?: string }> {
  const apiUrl = Deno.env.get("WHATSAPP_API_URL")
  const apiToken = Deno.env.get("WHATSAPP_API_TOKEN")

  if (!apiUrl || !apiToken) {
    return { ok: false, erro: "WHATSAPP_API_URL ou WHATSAPP_API_TOKEN não configurados" }
  }

  // PLACEHOLDER: adapte ao payload do seu provedor (Evolution, Z-API, Meta Cloud API…)
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiToken}`,
    },
    body: JSON.stringify({
      phone: telefone,
      message: mensagem,
      // instance: Deno.env.get("WHATSAPP_INSTANCE_ID"),
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    return { ok: false, erro: `API WhatsApp ${response.status}: ${body}` }
  }

  return { ok: true }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    })
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  )

  const hoje = new Date()
  const limite = new Date(hoje)
  limite.setDate(limite.getDate() + DIAS_ANTECEDENCIA)
  const limiteIso = limite.toISOString().split("T")[0]
  const hojeIso = hoje.toISOString().split("T")[0]

  const { data: assinaturas, error } = await supabase
    .from("v_assinaturas_com_cliente")
    .select("*")
    .neq("status_pagamento", "Pago")
    .gte("data_vencimento", hojeIso)
    .lte("data_vencimento", limiteIso)

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }

  const resultados: Array<{ assinatura_id: string; status: string }> = []

  for (const assinatura of (assinaturas ?? []) as AssinaturaComCliente[]) {
    const telefone = formatarTelefone(
      assinatura.whatsapp_ddi,
      assinatura.whatsapp_ddd,
      assinatura.whatsapp_numero,
    )
    const mensagem = montarMensagem(assinatura)

    const { data: jaEnviado } = await supabase
      .from("whatsapp_notificacoes")
      .select("id")
      .eq("assinatura_id", assinatura.id)
      .eq("tipo", "lembrete_3_dias")
      .gte("created_at", `${hojeIso}T00:00:00`)
      .maybeSingle()

    if (jaEnviado) {
      resultados.push({ assinatura_id: assinatura.id, status: "ignorado_ja_enviado" })
      continue
    }

    const envio = await enviarWhatsAppApi(telefone, mensagem)

    await supabase.from("whatsapp_notificacoes").insert({
      user_id: assinatura.user_id,
      assinatura_id: assinatura.id,
      cliente_id: assinatura.cliente_id,
      tipo: "lembrete_3_dias",
      status: envio.ok ? "enviado" : "erro",
      mensagem,
      erro_detalhe: envio.erro ?? null,
      enviado_em: envio.ok ? new Date().toISOString() : null,
    })

    resultados.push({
      assinatura_id: assinatura.id,
      status: envio.ok ? "enviado" : "erro",
    })
  }

  return new Response(
    JSON.stringify({
      processados: resultados.length,
      resultados,
    }),
    { headers: { "Content-Type": "application/json" } },
  )
})
