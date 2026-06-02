import type { Cliente } from "@/lib/types/database"

export function formatarTelefoneCompleto(cliente: Pick<Cliente, "whatsapp_ddi" | "whatsapp_ddd" | "whatsapp_numero">): string {
  return `${cliente.whatsapp_ddi}${cliente.whatsapp_ddd}${cliente.whatsapp_numero}`.replace(/\D/g, "")
}

export function montarMensagemCobranca(params: {
  nomeCliente: string
  nomePlano: string
  dataVencimento: string
  valor: number
  linkPagamento?: string | null
}): string {
  const vencimento = new Date(params.dataVencimento + "T12:00:00").toLocaleDateString("pt-BR")
  let msg =
    `Olá ${params.nomeCliente}! 👋\n\n` +
    `Lembrete: sua assinatura IPTV *${params.nomePlano}* vence em *${vencimento}*.\n` +
    `Valor: R$ ${params.valor.toFixed(2)}\n`

  if (params.linkPagamento) {
    msg += `\n💳 Pague online pelo link:\n${params.linkPagamento}\n`
  } else {
    msg += `\nResponda esta mensagem para regularizar o pagamento.`
  }

  return msg
}

/** Disparo manual via link público do WhatsApp (contingência) */
export function abrirWhatsAppWeb(telefone: string, mensagem: string): void {
  const url = `https://api.whatsapp.com/send?phone=${telefone}&text=${encodeURIComponent(mensagem)}`
  window.open(url, "_blank", "noopener,noreferrer")
}
