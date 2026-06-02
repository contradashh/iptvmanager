import { MessageCircle } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { criarLinkPagamento } from "@/lib/payments"
import { supabase } from "@/lib/supabase"
import { abrirWhatsAppWeb, formatarTelefoneCompleto, montarMensagemCobranca } from "@/lib/whatsapp"
import type {
  AssinaturaComCliente,
  Cobranca,
  WhatsappNotificacaoInsert,
} from "@/lib/types/database"

interface WhatsAppCobrancaButtonProps {
  assinatura: AssinaturaComCliente
  cobranca: Cobranca
  variant?: "default" | "outline" | "ghost"
  size?: "default" | "sm" | "icon"
}

export function WhatsAppCobrancaButton({
  assinatura,
  cobranca,
  variant = "outline",
  size = "sm",
}: WhatsAppCobrancaButtonProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)

  const handleClick = async () => {
    setLoading(true)
    try {
      let linkPagamento = cobranca.link_pagamento

      if (!linkPagamento && cobranca.status_pagamento !== "Pago") {
        const { data, error } = await criarLinkPagamento(cobranca.id)
        if (error) {
          toast.warning(`Link de pagamento indisponível: ${error}. Enviando sem link.`)
        } else if (data) {
          linkPagamento = data.link_pagamento
        }
      }

      const telefone = formatarTelefoneCompleto({
        whatsapp_ddi: assinatura.whatsapp_ddi,
        whatsapp_ddd: assinatura.whatsapp_ddd,
        whatsapp_numero: assinatura.whatsapp_numero,
      })

      const mensagem = montarMensagemCobranca({
        nomeCliente: assinatura.cliente_nome,
        nomePlano: assinatura.nome_plano,
        dataVencimento: cobranca.data_vencimento,
        valor: Number(cobranca.valor),
        linkPagamento,
      })

      if (user) {
        const log: WhatsappNotificacaoInsert = {
          user_id: user.id,
          assinatura_id: assinatura.id,
          cliente_id: assinatura.cliente_id,
          cobranca_id: cobranca.id,
          tipo: "manual",
          status: "enviado",
          mensagem,
          enviado_em: new Date().toISOString(),
        }
        await supabase.from("whatsapp_notificacoes").insert(log)
      }

      abrirWhatsAppWeb(telefone, mensagem)
      toast.success("WhatsApp aberto com a mensagem de cobrança")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      disabled={loading}
      onClick={() => void handleClick()}
    >
      <MessageCircle className="size-4" />
      {size !== "icon" && <span className="ml-1">{loading ? "..." : "WhatsApp"}</span>}
    </Button>
  )
}
