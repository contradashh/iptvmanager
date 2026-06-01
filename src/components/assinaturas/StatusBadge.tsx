import { Badge } from "@/components/ui/badge"
import {
  getVencimentoAlerta,
  getVencimentoLabel,
  type VencimentoAlerta,
} from "@/lib/subscription-status"
import type { StatusPagamento } from "@/lib/types/database"

const alertaVariant: Record<VencimentoAlerta, "default" | "secondary" | "destructive" | "outline"> = {
  ok: "secondary",
  proximo: "outline",
  vencido: "destructive",
}

const pagamentoVariant: Record<StatusPagamento, "default" | "secondary" | "destructive"> = {
  Pago: "default",
  Pendente: "secondary",
  Vencido: "destructive",
}

interface StatusBadgeProps {
  dataVencimento: string
  statusPagamento: StatusPagamento
}

export function VencimentoBadge({ dataVencimento, statusPagamento }: StatusBadgeProps) {
  const alerta = getVencimentoAlerta(dataVencimento, statusPagamento)

  if (alerta === "ok" && statusPagamento === "Pago") return null

  return (
    <Badge variant={alertaVariant[alerta]} className="whitespace-nowrap">
      {getVencimentoLabel(alerta)}
    </Badge>
  )
}

export function PagamentoBadge({ status }: { status: StatusPagamento }) {
  return <Badge variant={pagamentoVariant[status]}>{status}</Badge>
}
