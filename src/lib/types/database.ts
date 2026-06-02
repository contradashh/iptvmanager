export type ClienteStatus = "ativo" | "inativo"
export type StatusPagamento = "Pago" | "Pendente" | "Vencido"
export type AssinaturaStatus = "ativa" | "cancelada" | "suspensa"

export interface Profile {
  id: string
  nome: string | null
  email: string | null
  created_at: string
  updated_at: string
}

export interface Cliente {
  id: string
  user_id: string
  nome: string
  whatsapp_ddi: string
  whatsapp_ddd: string
  whatsapp_numero: string
  status: ClienteStatus
  created_at: string
  updated_at: string
}

/** Contrato recorrente — uma assinatura por cliente */
export interface IptvAssinatura {
  id: string
  user_id: string
  cliente_id: string
  nome_plano: string
  credencial_usuario: string | null
  credencial_senha: string | null
  credencial_url: string | null
  valor: number
  dia_vencimento: number
  data_inicio: string
  status_assinatura: AssinaturaStatus
  created_at: string
  updated_at: string
}

export type PagoVia = "manual" | "mercadopago"

/** Fatura mensal vinculada à assinatura */
export interface Cobranca {
  id: string
  user_id: string
  assinatura_id: string
  cliente_id: string
  competencia: string
  data_vencimento: string
  valor: number
  status_pagamento: StatusPagamento
  pago_em: string | null
  mp_preference_id: string | null
  mp_payment_id: string | null
  link_pagamento: string | null
  pago_via: PagoVia | null
  created_at: string
  updated_at: string
}

export interface AssinaturaComCliente extends IptvAssinatura {
  cliente_nome: string
  whatsapp_ddi: string
  whatsapp_ddd: string
  whatsapp_numero: string
  cliente_status: ClienteStatus
  proxima_cobranca_id: string | null
  data_vencimento: string | null
  proxima_competencia: string | null
  status_pagamento: StatusPagamento | null
  proxima_cobranca_valor: number | null
  dias_para_vencimento: number | null
  cobrancas_em_aberto: number
}

export interface CobrancaComCliente extends Cobranca {
  nome_plano: string
  dia_vencimento: number
  status_assinatura: AssinaturaStatus
  cliente_nome: string
  whatsapp_ddi: string
  whatsapp_ddd: string
  whatsapp_numero: string
}

export type ClienteInsert = {
  user_id: string
  nome: string
  whatsapp_ddi: string
  whatsapp_ddd: string
  whatsapp_numero: string
  status?: ClienteStatus
}

export type ClienteUpdate = Partial<Omit<ClienteInsert, "user_id">>

export type IptvAssinaturaInsert = {
  user_id: string
  cliente_id: string
  nome_plano: string
  credencial_usuario?: string | null
  credencial_senha?: string | null
  credencial_url?: string | null
  valor: number
  dia_vencimento: number
  data_inicio: string
  status_assinatura?: AssinaturaStatus
}

export type IptvAssinaturaUpdate = Partial<Omit<IptvAssinaturaInsert, "user_id">>

export type CobrancaInsert = {
  user_id: string
  assinatura_id: string
  cliente_id: string
  competencia: string
  data_vencimento: string
  valor: number
  status_pagamento?: StatusPagamento
  pago_em?: string | null
}

export type CobrancaUpdate = Partial<
  Pick<
    CobrancaInsert,
    "data_vencimento" | "valor" | "status_pagamento" | "pago_em"
  > & {
    mp_preference_id: string | null
    mp_payment_id: string | null
    link_pagamento: string | null
    pago_via: PagoVia | null
  }
>

export type WhatsappNotificacaoInsert = {
  user_id: string
  assinatura_id: string
  cliente_id: string
  cobranca_id?: string | null
  tipo: "lembrete_3_dias" | "vencimento" | "manual"
  status?: "pendente" | "enviado" | "erro"
  mensagem?: string | null
  erro_detalhe?: string | null
  enviado_em?: string | null
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: { id: string; nome?: string | null; email?: string | null }
        Update: Partial<Pick<Profile, "nome" | "email">>
        Relationships: []
      }
      clientes: {
        Row: Cliente
        Insert: ClienteInsert
        Update: ClienteUpdate
        Relationships: []
      }
      iptv_assinaturas: {
        Row: IptvAssinatura
        Insert: IptvAssinaturaInsert
        Update: IptvAssinaturaUpdate
        Relationships: []
      }
      cobrancas: {
        Row: Cobranca
        Insert: CobrancaInsert
        Update: CobrancaUpdate
        Relationships: []
      }
      whatsapp_notificacoes: {
        Row: {
          id: string
          user_id: string
          assinatura_id: string
          cliente_id: string
          cobranca_id: string | null
          tipo: string
          status: string
          mensagem: string | null
          erro_detalhe: string | null
          enviado_em: string | null
          created_at: string
        }
        Insert: WhatsappNotificacaoInsert
        Update: Partial<WhatsappNotificacaoInsert>
        Relationships: []
      }
    }
    Views: {
      v_assinaturas_com_cliente: {
        Row: AssinaturaComCliente
        Relationships: []
      }
      v_cobrancas_com_cliente: {
        Row: CobrancaComCliente
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      cliente_status: ClienteStatus
      status_pagamento: StatusPagamento
      assinatura_status: AssinaturaStatus
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
