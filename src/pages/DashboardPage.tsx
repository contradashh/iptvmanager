import { BellRing, TrendingUp } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { MetricCards } from "@/components/dashboard/MetricCards"
import { RevenueChart } from "@/components/dashboard/RevenueChart"
import { SubscriptionStatusChart } from "@/components/dashboard/SubscriptionStatusChart"
import { PageHeader } from "@/components/layout/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAssinaturas } from "@/hooks/useAssinaturas"
import { useCobrancasDashboard } from "@/hooks/useCobrancas"
import { useClientes } from "@/hooks/useClientes"
import { useDashboardMetrics } from "@/hooks/useDashboardMetrics"
import { formatCurrency } from "@/lib/format"
import { ScrollArea } from "@/components/ui/scroll-area"

export function DashboardPage() {
  const navigate = useNavigate()
  const { clientes, loading: loadingClientes } = useClientes()
  const { assinaturas, loading: loadingAssinaturas } = useAssinaturas()
  const { cobrancas, loading: loadingCobrancas } = useCobrancasDashboard()

  const loading = loadingClientes || loadingAssinaturas || loadingCobrancas
  const metrics = useDashboardMetrics(clientes.length, assinaturas, cobrancas)

  const proximas = cobrancas
    .filter((c) => c.status_pagamento !== "Pago")
    .slice(0, 5)

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Visão geral do seu negócio IPTV em tempo real"
        breadcrumbs={[{ label: "Início", href: "/" }, { label: "Dashboard" }]}
      />

      {metrics.faturasProximas7Dias > 0 && (
        <Alert>
          <BellRing className="size-4" />
          <AlertTitle>Cobranças próximas</AlertTitle>
          <AlertDescription>
            {metrics.faturasProximas7Dias} assinatura(s) vencem nos próximos 7 dias. Acesse{" "}
            <strong>Assinaturas</strong> para enviar lembretes via WhatsApp.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Visão geral</TabsTrigger>
          <TabsTrigger value="analytics">Análises</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <MetricCards metrics={metrics} />

          <div className="grid gap-6 lg:grid-cols-3 items-start">
            <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Próximos vencimentos</CardTitle>
              <CardDescription>Assinaturas que exigem cobrança</CardDescription>
            </CardHeader>
            
            <CardContent className="p-0">
              {/* 2. Definimos a altura fixa DIRETAMENTE no ScrollArea */}
              <ScrollArea className="h-[280px] px-6 pb-6"> 
                {proximas.length === 0 ? (
                  <p className="text-sm text-muted-foreground pt-2">Nenhuma pendência no momento.</p>
                ) : (
                  <ItemGroup>
                    {proximas.map((c) => (
                      <Item 
                        key={c.id} 
                        variant="outline" 
                        size="sm"
                        onClick={() => navigate(`/assinaturas/${c.assinatura_id}`)}
                        className="cursor-pointer transition-colors hover:bg-muted/50 active:scale-[0.99]"
                      >
                        <ItemMedia variant="icon">
                          <TrendingUp className="size-4" />
                        </ItemMedia>
                        <ItemContent>
                          <ItemTitle>{c.cliente_nome}</ItemTitle>
                          <ItemDescription>
                            {c.nome_plano} · {formatCurrency(Number(c.valor))} · venc.{" "}
                            {new Date(c.data_vencimento + "T12:00:00").toLocaleDateString("pt-BR")}
                          </ItemDescription>
                        </ItemContent>
                      </Item>
                    ))}
                  </ItemGroup>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

            <div className="lg:col-span-2">
              <RevenueChart data={metrics.chartByMonth} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <SubscriptionStatusChart data={metrics.chartByStatus} />
            <RevenueChart data={metrics.chartByMonth} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}