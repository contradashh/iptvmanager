import { ArrowLeft, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { toast } from "sonner"

import { AssinaturaInfoCard } from "@/components/assinaturas/AssinaturaInfoCard"
import { CobrancasTable } from "@/components/cobrancas/CobrancasTable"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAssinaturas } from "@/hooks/useAssinaturas"
import { useCobrancasPorAssinatura } from "@/hooks/useCobrancas"
import type { AssinaturaComCliente } from "@/lib/types/database"

export function AssinaturaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { getAssinaturaById } = useAssinaturas()
  const [assinatura, setAssinatura] = useState<AssinaturaComCliente | null>(null)
  const [loadingAssinatura, setLoadingAssinatura] = useState(true)

  const {
    cobrancas,
    loading: loadingCobrancas,
    sincronizarCobrancas,
    atualizarStatus,
    refetch,
  } = useCobrancasPorAssinatura(id)

  useEffect(() => {
    if (!id) return
    setLoadingAssinatura(true)
    void getAssinaturaById(id).then((data) => {
      setAssinatura(data)
      setLoadingAssinatura(false)
    })
  }, [id, getAssinaturaById])

  const handleSincronizar = async () => {
    if (!assinatura) return
    const { error, criadas } = await sincronizarCobrancas(assinatura)
    if (error) {
      toast.error(error)
      return
    }
    toast.success(criadas ? `${criadas} cobrança(s) gerada(s)` : "Nenhuma cobrança nova")
    void getAssinaturaById(assinatura.id).then(setAssinatura)
  }

  if (loadingAssinatura) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (!assinatura) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/assinaturas">
            <ArrowLeft className="size-4" />
            Voltar
          </Link>
        </Button>
        <p className="text-muted-foreground">Assinatura não encontrada.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={assinatura.cliente_nome}
        description={`Plano ${assinatura.nome_plano} · Vence todo dia ${assinatura.dia_vencimento}`}
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Assinaturas", href: "/assinaturas" },
          { label: assinatura.cliente_nome },
        ]}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/assinaturas">
                <ArrowLeft className="size-4" />
                Voltar
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => void handleSincronizar()}>
              <RefreshCw className="size-4" />
              Gerar cobranças
            </Button>
          </div>
        }
      />

      <AssinaturaInfoCard assinatura={assinatura} onUpdated={setAssinatura} />

      <CobrancasTable
        assinatura={assinatura}
        cobrancas={cobrancas}
        loading={loadingCobrancas}
        onAtualizarStatus={atualizarStatus}
        onRefresh={() => {
          void refetch()
          void getAssinaturaById(assinatura.id).then(setAssinatura)
        }}
      />
    </div>
  )
}
