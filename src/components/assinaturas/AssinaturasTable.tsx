import { useMemo, useState } from "react"
import { Plus, Tv } from "lucide-react"
import { toast } from "sonner"

import { AssinaturaFormDialog } from "@/components/assinaturas/AssinaturaFormDialog"
import { getAssinaturasColumns } from "@/components/assinaturas/assinaturas-columns"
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAssinaturas } from "@/hooks/useAssinaturas"
import { useClientes } from "@/hooks/useClientes"
import type { AssinaturaComCliente } from "@/lib/types/database"

export function AssinaturasTable() {
  const { assinaturas, loading, createAssinatura, updateAssinatura, deleteAssinatura } =
    useAssinaturas()
  const { clientes } = useClientes()
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<AssinaturaComCliente | null>(null)

  const columns = useMemo(
    () =>
      getAssinaturasColumns({
        onEdit: (a) => {
          setSelected(a)
          setFormOpen(true)
        },
        onDelete: (a) => {
          setSelected(a)
          setDeleteOpen(true)
        },
      }),
    [],
  )

  const handleDelete = async () => {
    if (!selected) return
    const { error } = await deleteAssinatura(selected.id)
    if (error) {
      toast.error(error)
      return
    }
    toast.success("Assinatura excluída")
    setDeleteOpen(false)
    setSelected(null)
  }

  const vencidas = assinaturas.filter((a) => a.cobrancas_em_aberto > 0 && a.status_pagamento === "Vencido").length
  const emAberto = assinaturas.reduce((acc, a) => acc + a.cobrancas_em_aberto, 0)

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
        title="Assinaturas IPTV"
        description="Planos, credenciais e alertas de vencimento"
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Assinaturas" },
        ]}
        actions={
          <Button
            onClick={() => {
              setSelected(null)
              setFormOpen(true)
            }}
            disabled={clientes.length === 0}
          >
            <Plus className="size-4" />
            Nova assinatura
          </Button>
        }
      />

      {clientes.length === 0 && (
        <Alert>
          <Tv className="size-4" />
          <AlertTitle>Cadastre um cliente primeiro</AlertTitle>
          <AlertDescription>
            É necessário ter pelo menos um cliente antes de criar assinaturas IPTV.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total de planos</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{assinaturas.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Cobranças em aberto</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{emAberto}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Com fatura vencida</CardDescription>
            <CardTitle className="text-3xl tabular-nums text-destructive">{vencidas}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={assinaturas}
        searchKey="cliente_nome"
        searchPlaceholder="Buscar por cliente..."
        emptyTitle="Nenhuma assinatura"
        emptyDescription="Vincule um plano IPTV a um cliente para começar."
      />

      <AssinaturaFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        assinatura={selected}
        clientes={clientes}
        clientesComAssinatura={assinaturas.map((a) => a.cliente_id)}
        onSubmit={async (data) => {
          if (selected) return updateAssinatura(selected.id, data)
          return createAssinatura(data)
        }}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir assinatura?</AlertDialogTitle>
            <AlertDialogDescription>
              Remover o plano <strong>{selected?.nome_plano}</strong> de{" "}
              <strong>{selected?.cliente_nome}</strong>?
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
