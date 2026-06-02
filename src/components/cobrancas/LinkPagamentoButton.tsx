import { Copy, ExternalLink } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { criarLinkPagamento } from "@/lib/payments"
import type { Cobranca } from "@/lib/types/database"

interface LinkPagamentoButtonProps {
  cobranca: Cobranca
  onLinkCreated?: () => void
}

export function LinkPagamentoButton({ cobranca, onLinkCreated }: LinkPagamentoButtonProps) {
  const [loading, setLoading] = useState(false)

  if (cobranca.status_pagamento === "Pago") return null

  const abrirOuGerar = async () => {
    setLoading(true)
    try {
      let link = cobranca.link_pagamento

      if (!link) {
        const { data, error } = await criarLinkPagamento(cobranca.id)
        if (error || !data) {
          toast.error(error ?? "Não foi possível gerar o link")
          return
        }
        link = data.link_pagamento
        onLinkCreated?.()
      }

      window.open(link, "_blank", "noopener,noreferrer")
    } finally {
      setLoading(false)
    }
  }

  const copiarLink = async () => {
    setLoading(true)
    try {
      let link = cobranca.link_pagamento

      if (!link) {
        const { data, error } = await criarLinkPagamento(cobranca.id)
        if (error || !data) {
          toast.error(error ?? "Não foi possível gerar o link")
          return
        }
        link = data.link_pagamento
        onLinkCreated?.()
      }

      await navigator.clipboard.writeText(link)
      toast.success("Link de pagamento copiado")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex gap-1">
      <Button variant="ghost" size="sm" disabled={loading} onClick={() => void abrirOuGerar()}>
        <ExternalLink className="size-4" />
      </Button>
      <Button variant="ghost" size="sm" disabled={loading} onClick={() => void copiarLink()}>
        <Copy className="size-4" />
      </Button>
    </div>
  )
}
