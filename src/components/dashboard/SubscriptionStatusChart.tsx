import { Cell, Pie, PieChart } from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const chartConfig = {
  Pago: { label: "Pago", color: "var(--chart-1)" },
  Pendente: { label: "Pendente", color: "var(--chart-3)" },
  Vencido: { label: "Vencido", color: "var(--destructive)" },
} satisfies ChartConfig

interface SubscriptionStatusChartProps {
  data: { status: string; total: number; fill: string }[]
}

export function SubscriptionStatusChart({ data }: SubscriptionStatusChartProps) {
  const filtered = data.filter((d) => d.total > 0)

  return (
    <Card className="transition-shadow duration-200 hover:shadow-md">
      <CardHeader>
        <CardTitle>Status das assinaturas</CardTitle>
        <CardDescription>Distribuição por situação de pagamento</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto aspect-square h-[280px]">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Pie
              data={filtered}
              dataKey="total"
              nameKey="status"
              innerRadius={60}
              strokeWidth={2}
            >
              {filtered.map((entry) => (
                <Cell key={entry.status} fill={entry.fill} />
              ))}
            </Pie>
            <ChartLegend content={<ChartLegendContent nameKey="status" />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
