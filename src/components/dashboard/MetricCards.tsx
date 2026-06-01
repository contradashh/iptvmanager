import { AlertTriangle, CreditCard, TrendingUp, Users } from "lucide-react"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card"
import { Progress } from "@/components/ui/progress"
import { formatCurrency } from "@/lib/format"
import type { DashboardMetrics } from "@/hooks/useDashboardMetrics"

interface MetricCardsProps {
  metrics: DashboardMetrics
}

const cards = [
  {
    key: "totalClientes" as const,
    title: "Total de Clientes",
    description: "Base cadastrada na plataforma",
    icon: Users,
    format: (v: number) => String(v),
    progress: (m: DashboardMetrics) =>
      m.totalClientes > 0 ? Math.min(100, (m.assinaturasAtivas / m.totalClientes) * 100) : 0,
    hint: "Proporção de clientes com assinaturas ativas",
  },
  {
    key: "assinaturasAtivas" as const,
    title: "Assinaturas Ativas",
    description: "Planos em dia ou pendentes",
    icon: TrendingUp,
    format: (v: number) => String(v),
    progress: () => 72,
    hint: "Assinaturas não vencidas com cliente ativo",
  },
  {
    key: "faturasProximas7Dias" as const,
    title: "Vencendo em 7 dias",
    description: "Requerem atenção imediata",
    icon: AlertTriangle,
    format: (v: number) => String(v),
    progress: (m: DashboardMetrics) => Math.min(100, m.faturasProximas7Dias * 15),
    hint: "Faturas pendentes com vencimento na próxima semana",
  },
  {
    key: "faturamentoMensalEstimado" as const,
    title: "Faturamento mensal",
    description: "Estimativa por vencimentos do mês",
    icon: CreditCard,
    format: (v: number) => formatCurrency(v),
    progress: () => 58,
    hint: "Soma dos valores com vencimento no mês atual",
  },
]

export function MetricCards({ metrics }: MetricCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ key, title, description, icon: Icon, format, progress, hint }) => (
        <HoverCard key={key} openDelay={200}>
          <HoverCardTrigger asChild>
            <Card className="cursor-default transition-all duration-200 hover:border-primary/20 hover:shadow-md">
              <CardHeader className="pb-2">
                <CardDescription>{description}</CardDescription>
                <CardTitle className="text-2xl font-bold tabular-nums">
                  {format(metrics[key])}
                </CardTitle>
                <CardAction>
                  <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </div>
                </CardAction>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">{title}</p>
                <Progress value={progress(metrics)} className="h-1.5" />
              </CardContent>
            </Card>
          </HoverCardTrigger>
          <HoverCardContent className="w-64 text-sm" align="start">
            {hint}
          </HoverCardContent>
        </HoverCard>
      ))}
    </div>
  )
}
