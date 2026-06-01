import {
  addMonths,
  format,
  parseISO,
  startOfMonth,
} from "date-fns"

import type { IptvAssinatura } from "@/lib/types/database"

/** Calcula a data de vencimento para um mês/ano e dia fixo (ajusta fim do mês). */
export function calcularDataVencimento(ano: number, mes: number, diaVencimento: number): string {
  const ultimoDia = new Date(ano, mes, 0).getDate()
  const dia = Math.min(diaVencimento, ultimoDia)
  return format(new Date(ano, mes - 1, dia), "yyyy-MM-dd")
}

export function competenciaFromDate(date: Date): string {
  return format(startOfMonth(date), "yyyy-MM-dd")
}

export interface CobrancaGerada {
  competencia: string
  data_vencimento: string
  valor: number
}

/** Gera competências mensais da data de início até o mês atual + mesesFuturos. */
export function gerarCobrancasPendentes(
  assinatura: Pick<IptvAssinatura, "data_inicio" | "dia_vencimento" | "valor">,
  competenciasExistentes: string[],
  mesesFuturos = 1,
): CobrancaGerada[] {
  const inicio = startOfMonth(parseISO(`${assinatura.data_inicio}T12:00:00`))
  const hoje = new Date()
  const fim = addMonths(startOfMonth(hoje), mesesFuturos)

  const existentes = new Set(competenciasExistentes)
  const geradas: CobrancaGerada[] = []

  let cursor = inicio
  while (cursor <= fim) {
    const competencia = competenciaFromDate(cursor)
    if (!existentes.has(competencia)) {
      const ano = cursor.getFullYear()
      const mes = cursor.getMonth() + 1
      geradas.push({
        competencia,
        data_vencimento: calcularDataVencimento(ano, mes, assinatura.dia_vencimento),
        valor: Number(assinatura.valor),
      })
    }
    cursor = addMonths(cursor, 1)
  }

  return geradas
}

export function extrairDiaVencimento(dataIso: string): number {
  return parseISO(`${dataIso}T12:00:00`).getDate()
}
