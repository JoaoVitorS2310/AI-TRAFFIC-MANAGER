"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  FileText,
  Film,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

export const navGroups: NavGroup[] = [
  {
    label: "Monitoramento",
    items: [
      { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
      { href: "/central", label: "Central de Campanhas", icon: Sparkles },
      { href: "/analytics", label: "Analytics", icon: Activity },
    ],
  },
  {
    label: "Criação",
    items: [
      { href: "/campanha/nova", label: "Nova campanha", icon: Plus },
      { href: "/campanha/publicar", label: "Publicar", icon: Send },
      { href: "/campanha/editar-video", label: "Editar vídeo", icon: Film },
      { href: "/campanha/pesquisa", label: "Pesquisa", icon: Search },
      { href: "/campanha/creditos", label: "Créditos", icon: Wallet },
    ],
  },
  {
    label: "Inteligência",
    items: [
      { href: "/ai", label: "Insights da IA", icon: Bot },
      { href: "/ai/ajustes", label: "Ajustes com IA", icon: Sparkles },
      { href: "/chat/assistente", label: "Assistente de IA", icon: MessageSquare },
      { href: "/optimizations", label: "Otimizações", icon: SlidersHorizontal },
      { href: "/reports", label: "Relatórios", icon: FileText },
    ],
  },
  {
    label: "Conta",
    items: [
      { href: "/settings", label: "Configurações", icon: Settings },
      { href: "/settings/notificacoes", label: "Notificações", icon: Bell },
    ],
  },
];

export function SidebarNav({
  collapsed = false,
  onNavigate,
  className,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex flex-1 flex-col gap-7 overflow-y-auto", className)} aria-label="Navegação principal">
      {navGroups.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <div className="mb-3 flex items-center gap-2 px-3">
              <span aria-hidden className="h-px w-3 bg-primary/50" />
              <p className="text-[11px] text-muted-foreground">{group.label}</p>
            </div>
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const link = (
                <Link
                  href={item.href}
                  transitionTypes={["nav-forward"]}
                  onClick={onNavigate}
                  aria-label={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-200",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-sidebar-accent/80 text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-sidebar-accent/40 hover:text-foreground",
                  )}
                >
                  {active && <span aria-hidden className="atm-rail atm-brand-gradient absolute left-0 top-2 h-[calc(100%-1rem)] w-1 rounded-full" />}
                  <span className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                    active ? "atm-brand-gradient atm-glow-ring text-primary-foreground" : "group-hover:bg-sidebar-accent/60",
                  )}>
                    <item.icon aria-hidden className="size-4" />
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {active && !collapsed && <span aria-hidden className="ml-auto size-1.5 rounded-full bg-primary" />}
                </Link>
              );
              return (
                <li key={item.href}>
                  {collapsed ? <Tooltip label={item.label}>{link}</Tooltip> : link}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="mt-auto hidden lg:block">
        <Link
          href="/"
          transitionTypes={["nav-back"]}
          aria-label="Voltar ao site"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-muted-foreground transition-colors  ",
            collapsed && "justify-center px-0",
          )}
        >
          <BarChart3 aria-hidden className="size-4" />
          {!collapsed && "Voltar ao site"}
        </Link>
      </div>
    </nav>
  );
}
