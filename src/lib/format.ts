export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value)
}

export function formatDate(date: string): string {
  return new Date(date + "T12:00:00").toLocaleDateString("pt-BR")
}

export function formatCompetencia(competencia: string): string {
  const date = new Date(competencia + "T12:00:00")
  return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
}
