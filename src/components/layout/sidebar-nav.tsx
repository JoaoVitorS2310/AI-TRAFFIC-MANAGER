"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Camera,
  ClipboardCheck,
  CreditCard,
  Film,
  LayoutDashboard,
  Link2,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Users,
  UserRound,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

/**
 * Navegação canônica da Fase 1: cinco agrupamentos, no máximo seis itens cada.
 * Rotas antigas (/central, /analytics, /boas-vindas) saem do menu, mas seguem
 * acessíveis por seus fluxos próprios — nada foi apagado.
 */
export const navGroups: NavGroup[] = [
  {
    label: "Visão geral",
    items: [
      { href: "/dashboard", label: "Resumo", icon: LayoutDashboard },
      { href: "/reports", label: "Relatórios", icon: BarChart3 },
      { href: "/publico", label: "Meu público", icon: Users },
    ],
  },
  {
    label: "Inteligência",
    items: [
      { href: "/ai", label: "Insights", icon: Sparkles },
      { href: "/chat/assistente", label: "Assistente", icon: MessageSquareText },
      { href: "/inteligencia/instagram", label: "Instagram", icon: Camera },
      { href: "/ai/ajustes", label: "Ajustes", icon: SlidersHorizontal },
    ],
  },
  {
    label: "Marketing",
    items: [
      { href: "/campaigns", label: "Campanhas", icon: Megaphone },
      { href: "/criativos", label: "Criativos", icon: Film },
      { href: "/campanha/nova", label: "Criar campanha", icon: Plus },
    ],
  },
  {
    label: "Automação",
    items: [
      { href: "/optimizations", label: "Aprovações", icon: ClipboardCheck },
      { href: "/automacao/comentarios", label: "Comentários", icon: MessageCircle },
      { href: "/ai/ajustes", label: "Regras", icon: Workflow },
    ],
  },
  {
    label: "Configurações",
    items: [
      { href: "/settings", label: "Perfil", icon: UserRound },
      { href: "/conta/meta", label: "Conexões", icon: Link2 },
      { href: "/saldo", label: "Plano", icon: CreditCard },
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

  // Quando duas rotas coincidem (ex.: /settings e /settings/notificacoes),
  // apenas a mais específica fica marcada como atual.
  const activeHref = navGroups
    .flatMap((group) => group.items)
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className={cn("flex flex-1 flex-col gap-6 overflow-y-auto", className)} aria-label="Navegação principal">
      {navGroups.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <div className="mb-2 px-3">
              <p className="text-xs font-medium text-muted-foreground">{group.label}</p>
            </div>
          )}
          <ul className="space-y-1">
            {group.items.map((item, index) => {
              const active = item.href === activeHref;
              const link = (
                <Link
                  href={item.href}
                  transitionTypes={["nav-forward"]}
                  onClick={onNavigate}
                  aria-label={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-sm px-2.5 py-2 text-sm transition-colors duration-200",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-surface-2 font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:bg-surface-2/60 hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="absolute left-0 top-2 h-[calc(100%-1rem)] w-0.5 rounded-full bg-primary"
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
                <li key={`${group.label}-${item.href}-${index}`}>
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
