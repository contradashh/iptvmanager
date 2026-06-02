import { supabase } from "@/lib/supabase"

export interface CreatePaymentResult {
  link_pagamento: string
  mp_preference_id: string
  reused: boolean
}

/** Gera (ou reutiliza) link Checkout Pro do Mercado Pago para uma cobrança */
export async function criarLinkPagamento(cobrancaId: string): Promise<{
  data: CreatePaymentResult | null
  error: string | null
}> {
  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token
  if (!token) {
    return { data: null, error: "Sessão expirada. Faça login novamente." }
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  if (!supabaseUrl) {
    return { data: null, error: "VITE_SUPABASE_URL não configurada" }
  }

  const response = await fetch(`${supabaseUrl}/functions/v1/create-payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ cobranca_id: cobrancaId }),
  })

  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    return {
      data: null,
      error: (body as { error?: string }).error ?? `Erro ${response.status}`,
    }
  }

  return { data: body as CreatePaymentResult, error: null }
}
