import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1"
import { criarPreferenciaMercadoPago } from "../_shared/mercadopago.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  const authHeader = req.headers.get("Authorization")
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Não autorizado" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  let body: { cobranca_id?: string }
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: "JSON inválido" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  const cobrancaId = body.cobranca_id
  if (!cobrancaId) {
    return new Response(JSON.stringify({ error: "cobranca_id é obrigatório" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  const supabaseUser = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  )

  const { data: cobranca, error } = await supabaseUser
    .from("v_cobrancas_com_cliente")
    .select("*")
    .eq("id", cobrancaId)
    .maybeSingle()

  if (error || !cobranca) {
    return new Response(JSON.stringify({ error: "Cobrança não encontrada" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  if (cobranca.status_pagamento === "Pago") {
    return new Response(JSON.stringify({ error: "Cobrança já está paga" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  if (cobranca.link_pagamento && cobranca.mp_preference_id) {
    return new Response(
      JSON.stringify({
        link_pagamento: cobranca.link_pagamento,
        mp_preference_id: cobranca.mp_preference_id,
        reused: true,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    )
  }

  const pref = await criarPreferenciaMercadoPago({
    id: cobranca.id,
    valor: Number(cobranca.valor),
    competencia: cobranca.competencia,
    data_vencimento: cobranca.data_vencimento,
    nome_plano: cobranca.nome_plano,
    cliente_nome: cobranca.cliente_nome,
  })

  if (!pref.ok) {
    return new Response(JSON.stringify({ error: pref.erro }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  const { error: updateError } = await supabaseUser
    .from("cobrancas")
    .update({
      mp_preference_id: pref.data.preference_id,
      link_pagamento: pref.data.link_pagamento,
    })
    .eq("id", cobrancaId)

  if (updateError) {
    return new Response(JSON.stringify({ error: updateError.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  return new Response(
    JSON.stringify({
      link_pagamento: pref.data.link_pagamento,
      mp_preference_id: pref.data.preference_id,
      reused: false,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  )
})
