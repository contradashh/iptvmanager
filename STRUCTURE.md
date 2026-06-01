# IPTV Manager — Estrutura de Pastas

```
iptv-manager/
├── supabase/
│   ├── migrations/
│   │   └── 20250601000000_initial_schema.sql   # Schema + RLS
│   └── functions/
│       └── whatsapp-reminder/
│           └── index.ts                          # Edge Function (CRON)
├── src/
│   ├── components/
│   │   ├── ui/                 # Shadcn UI (button, card, table, dialog…)
│   │   ├── layout/             # AppLayout, AppSidebar
│   │   ├── auth/               # ProtectedRoute
│   │   ├── data-table/         # DataTable reutilizável (TanStack Table)
│   │   ├── dashboard/          # MetricCards, gráficos
│   │   ├── clientes/           # CRUD clientes
│   │   ├── assinaturas/        # CRUD assinaturas + badges
│   │   └── whatsapp/           # Disparo manual WhatsApp
│   ├── hooks/
│   │   ├── useAuth.tsx         # Contexto de autenticação
│   │   ├── useClientes.ts
│   │   ├── useAssinaturas.ts
│   │   └── useDashboardMetrics.ts
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── whatsapp.ts
│   │   ├── subscription-status.ts
│   │   ├── format.ts
│   │   └── types/database.ts
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── ClientesPage.tsx
│   │   └── AssinaturasPage.tsx
│   ├── routes.tsx
│   ├── App.tsx
│   └── main.tsx
├── .env.example
└── STRUCTURE.md
```

## Próximos passos

1. Copie `.env.example` para `.env` e preencha as chaves do Supabase.
2. Execute a migration no SQL Editor do Supabase.
3. Crie um usuário em **Authentication → Users**.
4. `npm run dev`
