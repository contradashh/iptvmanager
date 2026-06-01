import { Calendar, KeyRound, Link2, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatCurrency, formatDate } from "@/lib/format"
import type { AssinaturaComCliente, AssinaturaStatus } from "@/lib/types/database"
import { PagamentoBadge } from "@/components/assinaturas/StatusBadge"

interface AssinaturaInfoCardProps {
  assinatura: AssinaturaComCliente
  onUpdated?: (a: AssinaturaComCliente) => void
}

const statusAssinaturaLabel: Record<AssinaturaStatus, { label: string; className: string }> = {
  ativa: { 
    label: "Ativa", 
    className: "bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20" 
  },
  cancelada: { 
    label: "Cancelada", 
    className: "bg-red-500/10 text-red-800 hover:bg-red-500/20 border-red-500/20" 
  },
  suspensa: { 
    label: "Suspensa", 
    className: "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 border-yellow-500/20" 
  },
}

export function AssinaturaInfoCard({ assinatura }: AssinaturaInfoCardProps) {
  const statusConfig = statusAssinaturaLabel[assinatura.status_assinatura]

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <User className="size-5 text-muted-foreground" />
              Dados da assinatura
            </CardTitle>
            <CardDescription>Contrato recorrente vinculado ao cliente</CardDescription>
          </div>
          <Badge variant="outline" className={cn("font-medium", statusConfig.className)}>
            {statusAssinaturaLabel[assinatura.status_assinatura]?.label ?? assinatura.status_assinatura}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Plano</p>
          <p className="text-sm font-medium">{assinatura.nome_plano}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Valor mensal</p>
          <p className="text-sm font-medium">{formatCurrency(Number(assinatura.valor))}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Dia de vencimento</p>
          <p className="flex items-center gap-1 text-sm font-medium">
            <Calendar className="size-3.5 text-muted-foreground" />
            Dia {assinatura.dia_vencimento}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Início do contrato</p>
          <p className="text-sm font-medium">{formatDate(assinatura.data_inicio)}</p>
        </div>

        {assinatura.data_vencimento && (
          <>
            <Separator className="col-span-full" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">Próxima cobrança</p>
              <p className="text-sm font-medium">{formatDate(assinatura.data_vencimento)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Status</p>
              {assinatura.status_pagamento ? (
                <PagamentoBadge status={assinatura.status_pagamento} />
              ) : (
                <span className="text-sm text-muted-foreground">—</span>
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Em aberto</p>
              <p className="text-sm font-medium">{assinatura.cobrancas_em_aberto} fatura(s)</p>
            </div>
          </>
        )}

        {(assinatura.credencial_usuario || assinatura.credencial_url) && (
          <>
            <Separator className="col-span-full" />
            {assinatura.credencial_usuario && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Usuário IPTV</p>
                <p className="flex items-center gap-1 font-mono text-sm">
                  <KeyRound className="size-3.5" />
                  {assinatura.credencial_usuario}
                </p>
              </div>
            )}
            {assinatura.credencial_url && (
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-muted-foreground">URL</p>
                <p className="flex items-center gap-1 truncate font-mono text-sm">
                  <Link2 className="size-3.5 shrink-0" />
                  {assinatura.credencial_url}
                </p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
