import { useCallback, useEffect, useState } from "react"

import { useAuth } from "@/hooks/useAuth"
import { supabase } from "@/lib/supabase"
import type { Cliente, ClienteInsert, ClienteStatus } from "@/lib/types/database"

export type ClienteInput = {
  nome: string
  whatsapp_ddi: string
  whatsapp_ddd: string
  whatsapp_numero: string
  status: ClienteStatus
}

export function useClientes() {
  const { user } = useAuth()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchClientes = useCallback(async () => {
    if (!user) return

    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from("clientes")
      .select("*")
      .order("created_at", { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setClientes(data ?? [])
    }

    setLoading(false)
  }, [user])

  useEffect(() => {
    void fetchClientes()
  }, [fetchClientes])

  const createCliente = async (input: ClienteInput) => {
    if (!user) return { error: "Usuário não autenticado" }

    const payload: ClienteInsert = { ...input, user_id: user.id }
    const { error: insertError } = await supabase.from("clientes").insert(payload)

    if (!insertError) await fetchClientes()
    return { error: insertError?.message ?? null }
  }

  const updateCliente = async (id: string, input: ClienteInput) => {
    const { error: updateError } = await supabase.from("clientes").update(input).eq("id", id)

    if (!updateError) await fetchClientes()
    return { error: updateError?.message ?? null }
  }

  const deleteCliente = async (id: string) => {
    const { error: deleteError } = await supabase.from("clientes").delete().eq("id", id)

    if (!deleteError) await fetchClientes()
    return { error: deleteError?.message ?? null }
  }

  return {
    clientes,
    loading,
    error,
    refetch: fetchClientes,
    createCliente,
    updateCliente,
    deleteCliente,
  }
}
