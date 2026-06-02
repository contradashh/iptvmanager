/**
 * Envio de mensagens WhatsApp.
 *
 * Provedores suportados (WHATSAPP_PROVIDER):
 *   - evolution  — Evolution API (open source, self-hosted)
 *   - generic      — POST JSON { phone, message } com Bearer token
 *
 * Variáveis:
 *   WHATSAPP_PROVIDER       — evolution | generic (padrão: evolution)
 *   WHATSAPP_API_URL        — URL base (ex: https://evolution.seudominio.com)
 *   WHATSAPP_API_TOKEN      — apikey (Evolution) ou Bearer token
 *   WHATSAPP_INSTANCE_ID    — nome da instância (Evolution)
 */

export function formatarTelefone(ddi: string, ddd: string, numero: string): string {
  return `${ddi}${ddd}${numero}`.replace(/\D/g, "")
}

export async function enviarWhatsApp(
  telefone: string,
  mensagem: string,
): Promise<{ ok: boolean; erro?: string }> {
  const provider = (Deno.env.get("WHATSAPP_PROVIDER") ?? "evolution").toLowerCase()
  const apiUrl = Deno.env.get("WHATSAPP_API_URL")?.replace(/\/$/, "")
  const apiToken = Deno.env.get("WHATSAPP_API_TOKEN")

  if (!apiUrl || !apiToken) {
    return { ok: false, erro: "WHATSAPP_API_URL ou WHATSAPP_API_TOKEN não configurados" }
  }

  if (provider === "evolution") {
    const instance = Deno.env.get("WHATSAPP_INSTANCE_ID")
    if (!instance) {
      return { ok: false, erro: "WHATSAPP_INSTANCE_ID não configurado (Evolution API)" }
    }

    const response = await fetch(`${apiUrl}/message/sendText/${instance}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: apiToken,
      },
      body: JSON.stringify({
        number: telefone,
        text: mensagem,
      }),
    })

    if (!response.ok) {
      const body = await response.text()
      return { ok: false, erro: `Evolution API ${response.status}: ${body}` }
    }
    return { ok: true }
  }

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiToken}`,
    },
    body: JSON.stringify({ phone: telefone, message: mensagem }),
  })

  if (!response.ok) {
    const body = await response.text()
    return { ok: false, erro: `WhatsApp API ${response.status}: ${body}` }
  }

  return { ok: true }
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
