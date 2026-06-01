import { zodResolver } from "@hookform/resolvers/zod"
import { DollarSign, KeyRound, Link2 } from "lucide-react"
import { useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { z } from "zod"
import { toast } from "sonner"

import { ClientCombobox } from "@/components/ui/client-combobox"
import { DatePicker } from "@/components/ui/date-picker"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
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
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import type { AssinaturaInput } from "@/hooks/useAssinaturas"
import { extrairDiaVencimento } from "@/lib/billing"
import type { AssinaturaComCliente, AssinaturaStatus, Cliente } from "@/lib/types/database"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"

const schema = z.object({
  cliente_id: z.string().min(1, "Selecione um cliente"),
  nome_plano: z.string().min(1, "Plano obrigatório"),
  credencial_usuario: z.string().optional(),
  credencial_senha: z.string().optional(),
  credencial_url: z.string().optional(),
  data_inicio: z.string().min(1, "Data de início obrigatória"),
  dia_vencimento: z
    .number({ error: "Informe o dia" })
    .int()
    .min(1, "Dia entre 1 e 31")
    .max(31, "Dia entre 1 e 31"),
  valor: z.number({ error: "Valor obrigatório" }).positive("Valor deve ser positivo"),
  status_assinatura: z.enum(["ativa", "cancelada", "suspensa"]),
})

type FormValues = z.infer<typeof schema>

interface AssinaturaFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assinatura?: AssinaturaComCliente | null
  clientes: Cliente[]
  clientesComAssinatura?: string[]
  onSubmit: (data: AssinaturaInput) => Promise<{ error: string | null }>
}

export function AssinaturaFormDialog({
  open,
  onOpenChange,
  assinatura,
  clientes,
  clientesComAssinatura = [],
  onSubmit,
}: AssinaturaFormDialogProps) {
  const clientesFiltrados = clientes.filter(
    (c) => !clientesComAssinatura.includes(c.id) || c.id === assinatura?.cliente_id,
  )

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      cliente_id: "",
      nome_plano: "Mensal",
      credencial_usuario: "",
      credencial_senha: "",
      credencial_url: "",
      data_inicio: new Date().toISOString().split("T")[0],
      dia_vencimento: 10,
      valor: 0,
      status_assinatura: "ativa",
    },
  })

  useEffect(() => {
    if (assinatura) {
      reset({
        cliente_id: assinatura.cliente_id,
        nome_plano: assinatura.nome_plano,
        credencial_usuario: assinatura.credencial_usuario ?? "",
        credencial_senha: assinatura.credencial_senha ?? "",
        credencial_url: assinatura.credencial_url ?? "",
        data_inicio: assinatura.data_inicio,
        dia_vencimento: assinatura.dia_vencimento,
        valor: Number(assinatura.valor),
        status_assinatura: assinatura.status_assinatura,
      })
    } else {
      reset({
        cliente_id: "",
        nome_plano: "Mensal",
        credencial_usuario: "",
        credencial_senha: "",
        credencial_url: "",
        data_inicio: new Date().toISOString().split("T")[0],
        dia_vencimento: 10,
        valor: 0,
        status_assinatura: "ativa",
      })
    }
  }, [assinatura, open, reset])

  const submit = async (values: FormValues) => {
    const result = await onSubmit(values)
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success(assinatura ? "Assinatura atualizada" : "Assinatura criada")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{assinatura ? "Editar assinatura" : "Nova assinatura IPTV"}</DialogTitle>
          <DialogDescription>
            Um cliente possui uma única assinatura. As cobranças mensais são geradas automaticamente
            conforme o dia de vencimento.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)}>
          <FieldGroup>
            <Field data-invalid={!!errors.cliente_id}>
              <FieldLabel>Cliente</FieldLabel>
              <ClientCombobox
                clientes={clientesFiltrados}
                value={watch("cliente_id")}
                onChange={(id) => setValue("cliente_id", id, { shouldValidate: true })}
                disabled={!!assinatura}
              />
              <FieldError errors={[errors.cliente_id]} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.nome_plano}>
                <FieldLabel htmlFor="plano">Plano</FieldLabel>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Mensal, Anual..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mensal">Mensal</SelectItem>
                    <SelectItem value="anual">Anual</SelectItem>
                  </SelectContent>
                  </Select>
                <FieldError errors={[errors.nome_plano]} />
              </Field>
              <Field data-invalid={!!errors.valor}>
                <FieldLabel htmlFor="valor">Valor mensal</FieldLabel>
                <InputGroup>
                  <InputGroupAddon>
                    <DollarSign className="size-4" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="valor"
                    placeholder="0"
                    {...register("valor", { valueAsNumber: true })}
                  />
                </InputGroup>
                <FieldError errors={[errors.valor]} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.data_inicio}>
                <FieldLabel>Início do contrato</FieldLabel>
                <DatePicker
                  value={watch("data_inicio")}
                  onChange={(v) => {
                    setValue("data_inicio", v, { shouldValidate: true })
                    if (!assinatura && v) {
                      setValue("dia_vencimento", extrairDiaVencimento(v), { shouldValidate: true })
                    }
                  }}
                />
                <FieldError errors={[errors.data_inicio]} />
              </Field>
              <Field data-invalid={!!errors.dia_vencimento}>
                <FieldLabel htmlFor="dia">Dia do vencimento (todo mês)</FieldLabel>
                <Input
                  id="dia"
                  placeholder="10"
                  min={1}
                  max={31}
                  {...register("dia_vencimento", { valueAsNumber: true })}
                />
                <FieldDescription>Ex.: 10 = vence todo dia 10</FieldDescription>
                <FieldError errors={[errors.dia_vencimento]} />
              </Field>
            </div>

            <Field>
              <FieldLabel>Status da assinatura</FieldLabel>
              <Controller
                name="status_assinatura"
                control={control}
                render={({ field }) => (
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="flex flex-wrap gap-4"
                  >
                    {(["ativa", "suspensa", "cancelada"] as AssinaturaStatus[]).map((status) => (
                      <div key={status} className="flex items-center gap-2">
                        <RadioGroupItem value={status} id={`assinatura-${status}`} />
                        <Label htmlFor={`assinatura-${status}`} className="font-normal capitalize">
                          {status}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              />
            </Field>

            <Accordion type="single" collapsible className="rounded-lg border px-2">
              <AccordionItem value="credenciais" className="border-none">
                <AccordionTrigger className="py-3 text-sm hover:no-underline">
                  <span className="flex items-center gap-2">
                    <KeyRound className="size-4 text-muted-foreground" />
                    Credenciais IPTV (opcional)
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <FieldGroup className="pb-2">
                    <Field>
                      <FieldLabel htmlFor="usuario">Usuário</FieldLabel>
                      <Input id="usuario" {...register("credencial_usuario")} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="senha">Senha</FieldLabel>
                      <Input id="senha" type="password" {...register("credencial_senha")} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="url">URL do servidor</FieldLabel>
                      <InputGroup>
                        <InputGroupAddon>
                          <Link2 className="size-4" />
                        </InputGroupAddon>
                        <InputGroupInput id="url" {...register("credencial_url")} />
                      </InputGroup>
                    </Field>
                  </FieldGroup>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              {isSubmitting ? "Salvando..." : "Salvar assinatura"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
