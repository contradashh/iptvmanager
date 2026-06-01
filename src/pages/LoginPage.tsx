import { zodResolver } from "@hookform/resolvers/zod"
import { DoorOpen, Lock, Mail, Tv } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Navigate, useLocation } from "react-router-dom"
import { z } from "zod"

import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/useAuth"

const schema = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
})

type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const { signIn, session, loading } = useAuth()
  const location = useLocation()
  const [authError, setAuthError] = useState<string | null>(null)

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? "/"

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  })

  if (!loading && session) {
    return <Navigate to={from} replace />
  }

  const onSubmit = async (values: FormValues) => {
    setAuthError(null)
    const { error } = await signIn(values.email, values.password)
    if (error) setAuthError(error)
  }

  return (
    <div className="auth-grid relative flex min-h-svh flex-col items-center justify-center overflow-hidden p-6">
      <div className="absolute inset-0 bg-linear-to-br from-background via-background/95 to-muted/30" />
      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      <Card className="relative z-10 w-full max-w-md border shadow-2xl">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg ring-4 ring-primary/10">
            <Tv className="size-7" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl tracking-tight">IPTV Manager</CardTitle>
            <CardDescription>Gestão de clientes e assinaturas</CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="email">E-mail</FieldLabel>
                <InputGroup>
                  <InputGroupAddon>
                    <Mail className="size-4" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="seuemail@email.com"
                    aria-invalid={!!errors.email}
                    {...register("email")}
                  />
                </InputGroup>
                <FieldError errors={[errors.email]} />
              </Field>

              <Field data-invalid={!!errors.password}>
                <FieldLabel htmlFor="password">Senha</FieldLabel>
                <InputGroup>
                  <InputGroupAddon>
                    <Lock className="size-4" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    aria-invalid={!!errors.password}
                    {...register("password")}
                  />
                </InputGroup>
                <FieldError errors={[errors.password]} />
              </Field>

              {authError && (
                <Alert variant="destructive">
                  <AlertDescription>{authError}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={isSubmitting || loading}>
                {isSubmitting ? <Spinner /> : <DoorOpen/> }
                {isSubmitting ? "Entrando..." : "Entrar na plataforma"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t bg-muted/30 py-4">
          <FieldDescription className="text-center">
            Acesso restrito para usuários internos
          </FieldDescription>
        </CardFooter>
      </Card>
    </div>
  )
}
