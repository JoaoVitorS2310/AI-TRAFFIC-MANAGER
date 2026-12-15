"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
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
 * Navegação canônica do painel: três agrupamentos, uma rota por item.
 * Cabe inteira na altura de uma tela de notebook sem rolagem (11 itens).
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
      { href: "/ai/ajustes", label: "Ajustes com IA", icon: Workflow },
    ],
  },
  {
    label: "Marketing e automação",
    items: [
      { href: "/campaigns", label: "Campanhas", icon: Megaphone },
      { href: "/campanha/criativo", label: "Criativos", icon: Film },
      { href: "/optimizations", label: "Aprovações", icon: ClipboardCheck },
      { href: "/automacao/comentarios", label: "Comentários", icon: MessageCircle },
    ],
  },
];

/**
 * Rotas de conta não ocupam espaço no menu principal: moram no menu do avatar
 * e continuam pesquisáveis pela paleta. O menu diário fica com 11 itens.
 */
export const accountLinks: NavItem[] = [
  { href: "/conta/meta", label: "Conexões", icon: Link2 },
  { href: "/saldo", label: "Plano e saldo", icon: CreditCard },
  { href: "/settings", label: "Configurações", icon: UserRound },
  { href: "/settings/notificacoes", label: "Notificações", icon: Bell },
];

/** Títulos de contexto para telas fora do menu, usados só no topo do celular. */
const extraTitles: Array<{ prefix: string; label: string }> = [
  { prefix: "/campanha/criativo", label: "Criativos" },
  { prefix: "/campanha", label: "Criar campanha" },
];

function longestMatch<T extends { href: string }>(pathname: string, items: T[]): T | undefined {
  return items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** Rótulo curto da página atual (topo do celular). */
export function currentPageLabel(pathname: string) {
  const navItem = longestMatch(pathname, [
    ...navGroups.flatMap((group) => group.items),
    ...accountLinks,
  ]);
  if (navItem) return navItem.label;
  const extra = extraTitles.find(
    (item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`),
  );
  return extra?.label ?? "Painel";
}

const ACTIVE_SPRING = { type: "spring", stiffness: 380, damping: 34 } as const;

/**
 * Menu do painel. Item ativo usa fundo cobre suave, texto em cobre e uma barra
 * de 2px que desliza entre itens com `layoutId` — o mesmo gesto em toda a casca.
 */
export function SidebarNav({
  collapsed = false,
  onNavigate,
  className,
  indicatorId = "nav-active",
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  className?: string;
  /** Identificador único para a barra animada quando existem dois menus na tela. */
  indicatorId?: string;
}) {
  const pathname = usePathname();
  const activeHref = longestMatch(
    pathname,
    navGroups.flatMap((group) => group.items),
  )?.href;

  return (
    <nav
      aria-label="Navegação principal"
      className={cn("nav-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-1", className)}
    >
      {navGroups.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[0.875rem] font-medium leading-5 text-muted-foreground">
              {group.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = item.href === activeHref;
              const link = (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[0.9375rem] transition-colors duration-[120ms]",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-primary-soft font-medium text-primary"
                      : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-0 flex items-center"
                    >
                      <motion.span
                        layoutId={indicatorId}
                        transition={ACTIVE_SPRING}
                        className="h-6 w-0.5 rounded-full bg-primary"
                      />
                    </span>
                  )}
                  <item.icon aria-hidden className="size-[18px] shrink-0" />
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
    </nav>
  );
}
