import { useMemo } from "react"
import { addDays, isWithinInterval, parseISO, startOfMonth, endOfMonth } from "date-fns"

import type { AssinaturaComCliente, CobrancaComCliente } from "@/lib/types/database"

export interface DashboardMetrics {
  totalClientes: number
  assinaturasAtivas: number
  faturasProximas7Dias: number
  faturamentoMensalEstimado: number
  chartByStatus: { status: string; total: number; fill: string }[]
  chartByMonth: { mes: string; receita: number }[]
}

export function useDashboardMetrics(
  clientesCount: number,
  assinaturas: AssinaturaComCliente[],
  cobrancas: CobrancaComCliente[],
): DashboardMetrics {
  return useMemo(() => {
    const hoje = new Date()
    const em7Dias = addDays(hoje, 7)
    const inicioMes = startOfMonth(hoje)
    const fimMes = endOfMonth(hoje)

    const assinaturasAtivas = assinaturas.filter(
      (a) => a.status_assinatura === "ativa" && a.cliente_status === "ativo",
    ).length

    const faturasProximas7Dias = cobrancas.filter((c) => {
      const venc = parseISO(c.data_vencimento)
      return (
        c.status_pagamento !== "Pago" &&
        isWithinInterval(venc, { start: hoje, end: em7Dias })
      )
    }).length

    const faturamentoMensalEstimado = cobrancas
      .filter((c) => {
        const venc = parseISO(c.data_vencimento)
        return isWithinInterval(venc, { start: inicioMes, end: fimMes })
      })
      .reduce((acc, c) => acc + Number(c.valor), 0)

    const statusCount = cobrancas.reduce(
      (acc, c) => {
        acc[c.status_pagamento] = (acc[c.status_pagamento] ?? 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    const chartByStatus = [
      { status: "Pago", total: statusCount.Pago ?? 0, fill: "var(--color-chart-1)" },
      { status: "Pendente", total: statusCount.Pendente ?? 0, fill: "var(--color-chart-3)" },
      { status: "Vencido", total: statusCount.Vencido ?? 0, fill: "var(--color-destructive)" },
    ]

    const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]
    const chartByMonth = meses.slice(0, hoje.getMonth() + 1).map((mes, index) => {
      const receita = cobrancas
        .filter((c) => {
          const d = parseISO(c.data_vencimento)
          return d.getMonth() === index && d.getFullYear() === hoje.getFullYear()
        })
        .reduce((acc, c) => acc + Number(c.valor), 0)

      return { mes, receita }
    })

    return {
      totalClientes: clientesCount,
      assinaturasAtivas,
      faturasProximas7Dias,
      faturamentoMensalEstimado,
      chartByStatus,
      chartByMonth,
    }
  }, [clientesCount, assinaturas, cobrancas])
}
