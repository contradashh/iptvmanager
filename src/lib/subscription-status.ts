import { differenceInDays, parseISO } from "date-fns"

import type { StatusPagamento } from "@/lib/types/database"

export type VencimentoAlerta = "ok" | "proximo" | "vencido"

const DIAS_PROXIMO_VENCIMENTO = 7

export function getVencimentoAlerta(
  dataVencimento: string,
  statusPagamento: StatusPagamento,
): VencimentoAlerta {
  if (statusPagamento === "Pago") return "ok"

  const dias = differenceInDays(parseISO(dataVencimento), new Date())

  if (dias < 0 || statusPagamento === "Vencido") return "vencido"
  if (dias <= DIAS_PROXIMO_VENCIMENTO) return "proximo"
  return "ok"
}

export function getVencimentoLabel(alerta: VencimentoAlerta): string {
  const labels: Record<VencimentoAlerta, string> = {
    ok: "Em dia",
    proximo: "Próximo ao vencimento",
    vencido: "Vencida",
  }
  return labels[alerta]
}
