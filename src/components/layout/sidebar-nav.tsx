"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bot,
  Film,
  LayoutDashboard,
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

/**
 * Navegação canônica: 8 itens em três agrupamentos.
 * Rotas antigas (/central, /analytics, /chat/assistente, /boas-vindas) saem
 * do menu; continuam acessíveis por alias ou por seus fluxos próprios.
 */
export const navGroups: NavGroup[] = [
  {
    label: "Trabalho",
    items: [
      { href: "/dashboard", label: "Início", icon: LayoutDashboard },
      { href: "/campanhas", label: "Campanhas", icon: BarChart3 },
      { href: "/campanha/nova", label: "Criar com IA", icon: Sparkles },
      { href: "/campanha/criativo", label: "Criativos", icon: Film },
    ],
  },
  {
    label: "Inteligência",
    items: [
      { href: "/ai", label: "IA copiloto", icon: Bot },
      { href: "/ai/ajustes", label: "Ajustes", icon: SlidersHorizontal },
    ],
  },
  {
    label: "Conta",
    items: [
      { href: "/campanha/creditos", label: "Saldo", icon: Wallet },
      { href: "/settings", label: "Configurações", icon: Settings },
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
              <p className="atm-kicker text-muted-foreground">{group.label}</p>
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
                    "group relative flex min-h-11 items-center gap-3 rounded-sm px-2.5 py-2 text-sm font-medium transition-colors duration-200",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-surface-2 text-foreground"
                      : "text-muted-foreground hover:bg-surface-2/60 hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="atm-rail absolute left-0 top-2 h-[calc(100%-1rem)] w-[3px] rounded-full bg-primary"
                    />
                  )}
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-md transition-colors",
                      active ? "bg-primary-soft text-primary" : "group-hover:bg-surface-3",
                    )}
                  >
                    <item.icon aria-hidden className="size-4" />
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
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
            "flex min-h-11 items-center gap-3 rounded-sm px-3 py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground",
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
