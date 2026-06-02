import { useCallback, useEffect, useState } from "react"

import { useAuth } from "@/hooks/useAuth"
import { gerarCobrancasPendentes } from "@/lib/billing"
import { supabase } from "@/lib/supabase"
import type {
  Cobranca,
  CobrancaComCliente,
  CobrancaInsert,
  CobrancaUpdate,
  IptvAssinatura,
  StatusPagamento,
} from "@/lib/types/database"

export function useCobrancasPorAssinatura(assinaturaId: string | undefined) {
  const { user } = useAuth()
  const [cobrancas, setCobrancas] = useState<Cobranca[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCobrancas = useCallback(async () => {
    if (!user || !assinaturaId) return

    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from("cobrancas")
      .select("*")
      .eq("assinatura_id", assinaturaId)
      .order("competencia", { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setCobrancas(data ?? [])
    }

    setLoading(false)
  }, [user, assinaturaId])

  useEffect(() => {
    void fetchCobrancas()
  }, [fetchCobrancas])

  const sincronizarCobrancas = async (assinatura: IptvAssinatura) => {
    if (!user) return { error: "Usuário não autenticado" }

    const competencias = cobrancas.map((c) => c.competencia)
    const novas = gerarCobrancasPendentes(assinatura, competencias)

    if (novas.length === 0) return { error: null, criadas: 0 }

    const inserts: CobrancaInsert[] = novas.map((c) => ({
      user_id: user.id,
      assinatura_id: assinatura.id,
      cliente_id: assinatura.cliente_id,
      competencia: c.competencia,
      data_vencimento: c.data_vencimento,
      valor: c.valor,
    }))

    const { error: insertError } = await supabase.from("cobrancas").insert(inserts)

    if (!insertError) await fetchCobrancas()
    return { error: insertError?.message ?? null, criadas: novas.length }
  }

  const atualizarStatus = async (cobrancaId: string, status: StatusPagamento) => {
    const payload: CobrancaUpdate = {
      status_pagamento: status,
      pago_em: status === "Pago" ? new Date().toISOString() : null,
      pago_via: status === "Pago" ? "manual" : null,
    }

    const { error: updateError } = await supabase
      .from("cobrancas")
      .update(payload)
      .eq("id", cobrancaId)

    if (!updateError) await fetchCobrancas()
    return { error: updateError?.message ?? null }
  }

  return {
    cobrancas,
    loading,
    error,
    refetch: fetchCobrancas,
    sincronizarCobrancas,
    atualizarStatus,
  }
}

export function useCobrancasDashboard() {
  const { user } = useAuth()
  const [cobrancas, setCobrancas] = useState<CobrancaComCliente[]>([])
  const [loading, setLoading] = useState(true)

  const fetchCobrancas = useCallback(async () => {
    if (!user) return

    setLoading(true)
    const { data } = await supabase
      .from("v_cobrancas_com_cliente")
      .select("*")
      .order("data_vencimento", { ascending: true })

    setCobrancas(data ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    void fetchCobrancas()
  }, [fetchCobrancas])

  return { cobrancas, loading, refetch: fetchCobrancas }
}
