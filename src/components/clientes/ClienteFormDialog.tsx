import { zodResolver } from "@hookform/resolvers/zod"
import { Phone, User } from "lucide-react"
import { useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { z } from "zod"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import type { ClienteInput } from "@/hooks/useClientes"
import type { Cliente } from "@/lib/types/database"

const schema = z.object({
  nome: z.string().min(2, "Nome obrigatório"),
  whatsapp_ddi: z.string().min(1, "DDI obrigatório"),
  whatsapp_ddd: z.string().min(2, "DDD obrigatório"),
  whatsapp_numero: z.string().min(8, "Número obrigatório"),
  status: z.enum(["ativo", "inativo"]),
})

type FormValues = z.infer<typeof schema>

interface ClienteFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cliente?: Cliente | null
  onSubmit: (data: ClienteInput) => Promise<{ error: string | null }>
}

export function ClienteFormDialog({
  open,
  onOpenChange,
  cliente,
  onSubmit,
}: ClienteFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nome: "",
      whatsapp_ddi: "55",
      whatsapp_ddd: "",
      whatsapp_numero: "",
      status: "ativo",
    },
  })

  useEffect(() => {
    if (cliente) {
      reset({
        nome: cliente.nome,
        whatsapp_ddi: cliente.whatsapp_ddi,
        whatsapp_ddd: cliente.whatsapp_ddd,
        whatsapp_numero: cliente.whatsapp_numero,
        status: cliente.status,
      })
    } else {
      reset({
        nome: "",
        whatsapp_ddi: "55",
        whatsapp_ddd: "",
        whatsapp_numero: "",
        status: "ativo",
      })
    }
  }, [cliente, open, reset])

  const submit = async (values: FormValues) => {
    const result = await onSubmit(values)
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success(cliente ? "Cliente atualizado" : "Cliente criado")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{cliente ? "Editar cliente" : "Novo cliente"}</DialogTitle>
          <DialogDescription>
            Dados de contato usados para cobranças e lembretes automáticos via WhatsApp.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)}>
          <FieldGroup>
            <Field data-invalid={!!errors.nome}>
              <FieldLabel htmlFor="nome">Nome completo</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <User className="size-4" />
                </InputGroupAddon>
                <InputGroupInput
                  id="nome"
                  placeholder="João Silva"
                  aria-invalid={!!errors.nome}
                  {...register("nome")}
                />
              </InputGroup>
              <FieldError errors={[errors.nome]} />
            </Field>

            <FieldSet>
              <FieldLegend variant="label">WhatsApp</FieldLegend>
              <FieldDescription>DDI, DDD e número sem formatação extra.</FieldDescription>
              <div className="grid grid-cols-3 gap-3">
                <Field data-invalid={!!errors.whatsapp_ddi}>
                  <FieldLabel htmlFor="ddi">DDI</FieldLabel>
                  <Input id="ddi" {...register("whatsapp_ddi")} placeholder="55" />
                </Field>
                <Field data-invalid={!!errors.whatsapp_ddd}>
                  <FieldLabel htmlFor="ddd">DDD</FieldLabel>
                  <Input id="ddd" {...register("whatsapp_ddd")} placeholder="11" />
                </Field>
                <Field data-invalid={!!errors.whatsapp_numero}>
                  <FieldLabel htmlFor="numero">Número</FieldLabel>
                  <InputGroup>
                    <InputGroupAddon>
                      <Phone className="size-4" />
                    </InputGroupAddon>
                    <InputGroupInput
                      id="numero"
                      placeholder="999999999"
                      {...register("whatsapp_numero")}
                    />
                  </InputGroup>
                </Field>
              </div>
              {(errors.whatsapp_ddi || errors.whatsapp_ddd || errors.whatsapp_numero) && (
                <FieldError
                  errors={[errors.whatsapp_ddi, errors.whatsapp_ddd, errors.whatsapp_numero]}
                />
              )}
            </FieldSet>

            <Field orientation="horizontal">
              <div className="flex flex-1 flex-col gap-1">
                <FieldLabel htmlFor="status-switch">Cliente ativo</FieldLabel>
                <FieldDescription>
                  Clientes inativos não aparecem em métricas de assinaturas ativas.
                </FieldDescription>
              </div>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Switch
                    id="status-switch"
                    checked={field.value === "ativo"}
                    onCheckedChange={(checked) =>
                      field.onChange(checked ? "ativo" : "inativo")
                    }
                  />
                )}
              />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              {isSubmitting ? "Salvando..." : "Salvar cliente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
