import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

export function SiteHeader() { // Corrigido o typo e adicionada a tipagem

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 w-full">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-10 mt-2" />
      
      <div className="flex-1 flex items-center">        
      </div>

      {/* O container acima com flex-1 garante que o ThemeToggle fique fixo na direita */}
      <ThemeToggle />
    </header>
  )
}