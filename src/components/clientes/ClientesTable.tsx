import { useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import { ClienteFormDialog } from "@/components/clientes/ClienteFormDialog"
import { getClientesColumns } from "@/components/clientes/clientes-columns"
import { DataTable } from "@/components/data-table/data-table"
import { PageHeader } from "@/components/layout/PageHeader"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useClientes } from "@/hooks/useClientes"
import type { Cliente } from "@/lib/types/database"

export function ClientesTable() {
  const { clientes, loading, createCliente, updateCliente, deleteCliente } = useClientes()
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<Cliente | null>(null)

  const columns = useMemo(
    () =>
      getClientesColumns({
        onEdit: (cliente) => {
          setSelected(cliente)
          setFormOpen(true)
        },
        onDelete: (cliente) => {
          setSelected(cliente)
          setDeleteOpen(true)
        },
      }),
    [],
  )

  const handleDelete = async () => {
    if (!selected) return
    const { error } = await deleteCliente(selected.id)
    if (error) {
      toast.error(error)
      return
    }
    toast.success("Cliente excluído")
    setDeleteOpen(false)
    setSelected(null)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Gerencie sua base de clientes IPTV"
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Clientes" },
        ]}
        actions={
          <ButtonGroup>
            <Button
              onClick={() => {
                setSelected(null)
                setFormOpen(true)
              }}
            >
              <Plus className="size-4" />
              Novo cliente
            </Button>
          </ButtonGroup>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total cadastrados</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{clientes.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Ativos</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {clientes.filter((c) => c.status === "ativo").length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Inativos</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {clientes.filter((c) => c.status === "inativo").length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={clientes}
        searchKey="nome"
        searchPlaceholder="Buscar por nome..."
        emptyTitle="Nenhum cliente cadastrado"
        emptyDescription="Clique em Novo cliente para começar a montar sua base."
      />

      <ClienteFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        cliente={selected}
        onSubmit={async (data) => {
          if (selected) return updateCliente(selected.id, data)
          return createCliente(data)
        }}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação remove <strong>{selected?.nome}</strong> e todas as assinaturas
              vinculadas. Não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void handleDelete()}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
