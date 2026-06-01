import { useCallback, useEffect, useState } from "react"

import { useAuth } from "@/hooks/useAuth"
import { gerarCobrancasPendentes } from "@/lib/billing"
import { supabase } from "@/lib/supabase"
import type {
  AssinaturaComCliente,
  AssinaturaStatus,
  CobrancaInsert,
  IptvAssinatura,
  IptvAssinaturaInsert,
  IptvAssinaturaUpdate,
} from "@/lib/types/database"

export type AssinaturaInput = {
  cliente_id: string
  nome_plano: string
  credencial_usuario?: string
  credencial_senha?: string
  credencial_url?: string
  dia_vencimento: number
  data_inicio: string
  valor: number
  status_assinatura: AssinaturaStatus
}

export function useAssinaturas() {
  const { user } = useAuth()
  const [assinaturas, setAssinaturas] = useState<AssinaturaComCliente[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAssinaturas = useCallback(async () => {
    if (!user) return

    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from("v_assinaturas_com_cliente")
      .select("*")
      .order("created_at", { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setAssinaturas(data ?? [])
    }

    setLoading(false)
  }, [user])

  useEffect(() => {
    void fetchAssinaturas()
  }, [fetchAssinaturas])

  const criarCobrancasIniciais = async (assinatura: IptvAssinatura) => {
    if (!user) return

    const novas = gerarCobrancasPendentes(assinatura, [])
    if (novas.length === 0) return

    const inserts: CobrancaInsert[] = novas.map((c) => ({
      user_id: user.id,
      assinatura_id: assinatura.id,
      cliente_id: assinatura.cliente_id,
      competencia: c.competencia,
      data_vencimento: c.data_vencimento,
      valor: c.valor,
    }))

    await supabase.from("cobrancas").insert(inserts)
  }

  const createAssinatura = async (input: AssinaturaInput) => {
    if (!user) return { error: "Usuário não autenticado" }

    const payload: IptvAssinaturaInsert = {
      ...input,
      user_id: user.id,
      credencial_usuario: input.credencial_usuario ?? null,
      credencial_senha: input.credencial_senha ?? null,
      credencial_url: input.credencial_url ?? null,
    }

    const { data, error: insertError } = await supabase
      .from("iptv_assinaturas")
      .insert(payload)
      .select()
      .single()

    if (insertError) return { error: insertError.message }

    if (data) await criarCobrancasIniciais(data)
    await fetchAssinaturas()
    return { error: null, id: data?.id as string }
  }

  const updateAssinatura = async (id: string, input: AssinaturaInput) => {
    const payload: IptvAssinaturaUpdate = {
      ...input,
      credencial_usuario: input.credencial_usuario ?? null,
      credencial_senha: input.credencial_senha ?? null,
      credencial_url: input.credencial_url ?? null,
    }

    const { data, error: updateError } = await supabase
      .from("iptv_assinaturas")
      .update(payload)
      .eq("id", id)
      .select()
      .single()

    if (updateError) return { error: updateError.message }

    if (data) {
      const { data: existentes } = await supabase
        .from("cobrancas")
        .select("competencia")
        .eq("assinatura_id", id)

      const novas = gerarCobrancasPendentes(
        data,
        (existentes ?? []).map((c) => c.competencia),
      )

      if (novas.length > 0 && user) {
        await supabase.from("cobrancas").insert(
          novas.map((c) => ({
            user_id: user.id,
            assinatura_id: id,
            cliente_id: data.cliente_id,
            competencia: c.competencia,
            data_vencimento: c.data_vencimento,
            valor: c.valor,
          })),
        )
      }
    }

    await fetchAssinaturas()
    return { error: null }
  }

  const deleteAssinatura = async (id: string) => {
    const { error: deleteError } = await supabase.from("iptv_assinaturas").delete().eq("id", id)

    if (!deleteError) await fetchAssinaturas()
    return { error: deleteError?.message ?? null }
  }

  const getAssinaturaById = useCallback(async (id: string): Promise<AssinaturaComCliente | null> => {
    const { data, error: fetchError } = await supabase
      .from("v_assinaturas_com_cliente")
      .select("*")
      .eq("id", id)
      .maybeSingle()
  
    if (fetchError || !data) return null
    return data
  }, []);

  return {
    assinaturas,
    loading,
    error,
    refetch: fetchAssinaturas,
    createAssinatura,
    updateAssinatura,
    deleteAssinatura,
    getAssinaturaById,
  }
}
