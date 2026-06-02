import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"

import { VencimentoBadge } from "@/components/assinaturas/StatusBadge"
import { LinkPagamentoButton } from "@/components/cobrancas/LinkPagamentoButton"
import { WhatsAppCobrancaButton } from "@/components/whatsapp/WhatsAppCobrancaButton"
import { DataTable } from "@/components/data-table/data-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCompetencia, formatCurrency, formatDate } from "@/lib/format"
import type { AssinaturaComCliente, Cobranca, StatusPagamento } from "@/lib/types/database"

interface CobrancasTableProps {
  assinatura: AssinaturaComCliente
  cobrancas: Cobranca[]
  loading: boolean
  onAtualizarStatus: (id: string, status: StatusPagamento) => Promise<{ error: string | null }>
  onRefresh: () => void
}

export function CobrancasTable({
  assinatura,
  cobrancas,
  loading,
  onAtualizarStatus,
  onRefresh,
}: CobrancasTableProps) {
  const columns: ColumnDef<Cobranca>[] = [
    {
      accessorKey: "competencia",
      header: "Competência",
      cell: ({ row }) => (
        <span className="capitalize">{formatCompetencia(row.original.competencia)}</span>
      ),
    },
    {
      accessorKey: "data_vencimento",
      header: "Vencimento",
      cell: ({ row }) => formatDate(row.original.data_vencimento),
    },
    {
      accessorKey: "valor",
      header: "Valor",
      cell: ({ row }) => formatCurrency(Number(row.original.valor)),
    },
    {
      accessorKey: "status_pagamento",
      header: "Pagamento",
      cell: ({ row }) => (
        <Select
          value={row.original.status_pagamento}
          onValueChange={async (v) => {
            const { error } = await onAtualizarStatus(row.original.id, v as StatusPagamento)
            if (error) toast.error(error)
            else {
              toast.success("Status atualizado")
              onRefresh()
            }
          }}
        >
          <SelectTrigger className="h-8 w-[130px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Pago">Pago</SelectItem>
            <SelectItem value="Pendente">Pendente</SelectItem>
            <SelectItem value="Vencido">Vencido</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
    {
      id: "alerta",
      header: "Alerta",
      cell: ({ row }) => (
        <VencimentoBadge
          dataVencimento={row.original.data_vencimento}
          statusPagamento={row.original.status_pagamento}
        />
      ),
    },
    {
      id: "pagamento",
      header: "Pagar",
      cell: ({ row }) => (
        <LinkPagamentoButton cobranca={row.original} onLinkCreated={onRefresh} />
      ),
    },
    {
      id: "whatsapp",
      header: "Cobrança",
      cell: ({ row }) => (
        <WhatsAppCobrancaButton
          assinatura={assinatura}
          cobranca={row.original}
          size="sm"
        />
      ),
    },
  ]

  if (loading) {
    return <Skeleton className="h-64 w-full rounded-xl" />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico de pagamentos</CardTitle>
        <CardDescription>
          Cobranças mensais geradas automaticamente conforme o dia de vencimento (
          {assinatura.dia_vencimento}).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          columns={columns}
          data={cobrancas}
          emptyTitle="Nenhuma cobrança"
          emptyDescription='Clique em "Gerar cobranças" para criar as faturas mensais.'
        />
      </CardContent>
    </Card>
  )
}
