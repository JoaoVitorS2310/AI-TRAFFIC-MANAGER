import Link from "next/link";
import {
  BarChart3,
  Bot,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Settings,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { OrgSwitcher } from "@/components/auth/org-switcher";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const navigation = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/campaigns", label: "Campanhas", icon: Target },
  { href: "/ai", label: "Insights da IA", icon: Bot },
  { href: "/chat", label: "Conversas", icon: MessageSquare },
  { href: "/optimizations", label: "Otimizações", icon: SlidersHorizontal },
  { href: "/reports", label: "Relatórios", icon: FileText },
];

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const tenant = await requireTenant();
  const memberships = await prisma.member.findMany({
    where: { userId: tenant.userId },
    select: { organization: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-sidebar p-4 text-sidebar-foreground lg:flex lg:flex-col">
        <Link href="/" className="mb-8 flex items-center gap-2 px-2 font-semibold tracking-tight">
          <BarChart3 className="size-5 text-primary" />
          AI Traffic Manager
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <Settings className="size-4" />
          Configurações
        </Link>
        <div className="mt-4 rounded-lg border border-border bg-background/60 p-3 text-xs text-muted-foreground">
          Organização: <strong className="text-foreground">{tenant.organizationName}</strong>
          <br />
          Papel: {tenant.role}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 border-b border-border px-6 py-4">
          <div className="flex items-center gap-2 lg:hidden">
            <BarChart3 className="size-5 text-primary" />
            <span className="font-semibold">AI Traffic Manager</span>
          </div>
          <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
            <OrgSwitcher
              organizations={memberships.map((item) => item.organization)}
              activeId={tenant.organizationId}
            />
            <span className="hidden sm:inline">{tenant.userEmail}</span>
            <ThemeToggle />
            <SignOutButton />
          </div>
        </header>
        <main className="atm-animate-in flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
