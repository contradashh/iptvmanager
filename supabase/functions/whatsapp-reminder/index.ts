/**
 * Edge Function: lembrete automático de cobrança via WhatsApp (3 dias antes do vencimento)
 *
 * Agende no Supabase Dashboard → Edge Functions → Cron:
 *   0 9 * * *  → todo dia às 09:00
 *
 * Secrets necessários: ver docs/INTEGRACOES.md
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1"
import { criarPreferenciaMercadoPago } from "../_shared/mercadopago.ts"
import {
  enviarWhatsApp,
  formatarTelefone,
  montarMensagemCobranca,
} from "../_shared/whatsapp.ts"

const DIAS_ANTECEDENCIA = 3

interface CobrancaComCliente {
  id: string
  user_id: string
  assinatura_id: string
  cliente_id: string
  competencia: string
  data_vencimento: string
  valor: number
  status_pagamento: string
  link_pagamento: string | null
  mp_preference_id: string | null
  nome_plano: string
  cliente_nome: string
  whatsapp_ddi: string
  whatsapp_ddd: string
  whatsapp_numero: string
}

async function garantirLinkPagamento(
  supabase: ReturnType<typeof createClient>,
  cobranca: CobrancaComCliente,
): Promise<string | null> {
  if (cobranca.link_pagamento) return cobranca.link_pagamento

  const pref = await criarPreferenciaMercadoPago({
    id: cobranca.id,
    valor: Number(cobranca.valor),
    competencia: cobranca.competencia,
    data_vencimento: cobranca.data_vencimento,
    nome_plano: cobranca.nome_plano,
    cliente_nome: cobranca.cliente_nome,
  })

  if (!pref.ok) {
    console.warn(`Link MP não criado para ${cobranca.id}:`, pref.erro)
    return null
  }

  await supabase
    .from("cobrancas")
    .update({
      mp_preference_id: pref.data.preference_id,
      link_pagamento: pref.data.link_pagamento,
    })
    .eq("id", cobranca.id)

  return pref.data.link_pagamento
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

  const { data: cobrancas, error } = await supabase
    .from("v_cobrancas_com_cliente")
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

  const resultados: Array<{ cobranca_id: string; status: string }> = []

  for (const cobranca of (cobrancas ?? []) as CobrancaComCliente[]) {
    const { data: jaEnviado } = await supabase
      .from("whatsapp_notificacoes")
      .select("id")
      .eq("cobranca_id", cobranca.id)
      .eq("tipo", "lembrete_3_dias")
      .gte("created_at", `${hojeIso}T00:00:00`)
      .maybeSingle()

    if (jaEnviado) {
      resultados.push({ cobranca_id: cobranca.id, status: "ignorado_ja_enviado" })
      continue
    }

    const linkPagamento = await garantirLinkPagamento(supabase, cobranca)

    const mensagem = montarMensagemCobranca({
      nomeCliente: cobranca.cliente_nome,
      nomePlano: cobranca.nome_plano,
      dataVencimento: cobranca.data_vencimento,
      valor: Number(cobranca.valor),
      linkPagamento,
    })

    const telefone = formatarTelefone(
      cobranca.whatsapp_ddi,
      cobranca.whatsapp_ddd,
      cobranca.whatsapp_numero,
    )

    const envio = await enviarWhatsApp(telefone, mensagem)

    await supabase.from("whatsapp_notificacoes").insert({
      user_id: cobranca.user_id,
      assinatura_id: cobranca.assinatura_id,
      cliente_id: cobranca.cliente_id,
      cobranca_id: cobranca.id,
      tipo: "lembrete_3_dias",
      status: envio.ok ? "enviado" : "erro",
      mensagem,
      erro_detalhe: envio.erro ?? null,
      enviado_em: envio.ok ? new Date().toISOString() : null,
    })

    resultados.push({
      cobranca_id: cobranca.id,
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
