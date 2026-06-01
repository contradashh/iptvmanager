import type { ColumnDef } from "@tanstack/react-table"
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { PagamentoBadge, VencimentoBadge } from "@/components/assinaturas/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDate } from "@/lib/format"
import type { AssinaturaComCliente } from "@/lib/types/database"

interface AssinaturasColumnsOptions {
  onEdit: (assinatura: AssinaturaComCliente) => void
  onDelete: (assinatura: AssinaturaComCliente) => void
}

function ActionsCell({
  row,
  onEdit,
  onDelete,
}: {
  row: { original: AssinaturaComCliente }
  onEdit: (a: AssinaturaComCliente) => void
  onDelete: (a: AssinaturaComCliente) => void
}) {
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onClick={() => navigate(`/assinaturas/${row.original.id}`)}>
          <Eye className="mr-2 size-4" />
          Ver detalhes
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(row.original)}>
          <Pencil className="mr-2 size-4" />
          Editar contrato
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onDelete(row.original)}
        >
          <Trash2 className="mr-2 size-4" />
          Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function getAssinaturasColumns({
  onEdit,
  onDelete,
}: AssinaturasColumnsOptions): ColumnDef<AssinaturaComCliente>[] {
  return [
    {
      id: "actions",
      header: "Ações",
      cell: ({ row }) => <ActionsCell row={row} onEdit={onEdit} onDelete={onDelete} />,
    },
    {
      accessorKey: "cliente_nome",
      header: "Cliente",
      cell: ({ row }) => (
        <Link
          to={`/assinaturas/${row.original.id}`}
          className="font-medium hover:underline"
        >
          {row.original.cliente_nome}
        </Link>
      ),
    },
    {
      accessorKey: "nome_plano",
      header: "Plano",
    },
    {
      accessorKey: "dia_vencimento",
      header: "Vencimento",
      cell: ({ row }) => (
        <span className="text-muted-foreground">Dia {row.original.dia_vencimento}</span>
      ),
    },
    {
      id: "proxima_cobranca",
      header: "Próxima fatura",
      cell: ({ row }) =>
        row.original.data_vencimento ? (
          formatDate(row.original.data_vencimento)
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      accessorKey: "valor",
      header: "Valor/mês",
      cell: ({ row }) => formatCurrency(Number(row.original.valor)),
    },
    {
      id: "status_pagamento",
      header: "Última cobrança",
      cell: ({ row }) =>
        row.original.status_pagamento ? (
          <PagamentoBadge status={row.original.status_pagamento} />
        ) : (
          <Badge variant="outline">Sem cobrança</Badge>
        ),
    },
    {
      id: "alerta",
      header: "Alerta",
      cell: ({ row }) =>
        row.original.data_vencimento && row.original.status_pagamento ? (
          <VencimentoBadge
            dataVencimento={row.original.data_vencimento}
            statusPagamento={row.original.status_pagamento}
          />
        ) : null,
    },
    {
      id: "em_aberto",
      header: "Em aberto",
      cell: ({ row }) =>
        row.original.cobrancas_em_aberto > 0 ? (
          <Badge variant="secondary">{row.original.cobrancas_em_aberto}</Badge>
        ) : (
          <span className="text-muted-foreground">0</span>
        ),
    },
  ]
}
