import { MessageCircle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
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

  const handleClick = async () => {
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
  }

  return (
    <Button variant={variant} size={size} onClick={() => void handleClick()}>
      <MessageCircle className="size-4" />
      {size !== "icon" && <span className="ml-1">WhatsApp</span>}
    </Button>
  )
}
