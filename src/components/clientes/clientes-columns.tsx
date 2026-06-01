import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatDate } from "@/lib/format"
import type { Cliente } from "@/lib/types/database"

interface ClientesColumnsOptions {
  onEdit: (cliente: Cliente) => void
  onDelete: (cliente: Cliente) => void
}

export function getClientesColumns({
  onEdit,
  onDelete,
}: ClientesColumnsOptions): ColumnDef<Cliente>[] {
  return [
    {
      id: "actions",
      header: "Ações",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => onEdit(row.original)}>
              <Pencil className="mr-2 size-4" />
              Editar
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
      ),
    },
    {
      accessorKey: "nome",
      header: "Nome",
    },
    {
      id: "whatsapp",
      header: "WhatsApp",
      cell: ({ row }) => {
        const c = row.original
        return `+${c.whatsapp_ddi} (${c.whatsapp_ddd}) ${c.whatsapp_numero}`
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "ativo" ? "default" : "secondary"}>
          {row.original.status}
        </Badge>
      ),
    },
    {
      accessorKey: "created_at",
      header: "Cadastro",
      cell: ({ row }) => formatDate(row.original.created_at.split("T")[0]),
    },
  ]
}
