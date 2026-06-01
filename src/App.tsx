import { AppRoutes } from "@/routes"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AuthProvider } from "@/hooks/useAuth"

export function App() {
  return (
    <AuthProvider>
      <TooltipProvider>
        <AppRoutes />
        <Toaster richColors position="top-right" />
      </TooltipProvider>
    </AuthProvider>
  )
}

export default App
