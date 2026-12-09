"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarNav, navGroups } from "./sidebar-nav";
import { OrgSwitcher } from "@/components/auth/org-switcher";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

type OrganizationOption = { id: string; name: string };

export function DashboardShell({
  children,
  userEmail,
  organizationId,
  organizationName,
  role,
  organizations,
}: {
  children: React.ReactNode;
  userEmail: string;
  organizationId: string;
  organizationName: string;
  role: string;
  organizations: OrganizationOption[];
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setSearchOpen(false);
      }
      if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA"].includes((event.target as HTMLElement).tagName)
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const items = navGroups.flatMap((group) => group.items);
    const term = query.trim().toLowerCase();
    return term ? items.filter((item) => item.label.toLowerCase().includes(term)) : items;
  }, [query]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar desktop */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-sidebar p-4 text-sidebar-foreground transition-all duration-200 lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <div className={cn("mb-8 flex items-center", collapsed ? "justify-center" : "justify-between px-2")}>
          <Link
            href="/dashboard"
            transitionTypes={["nav-forward"]}
            aria-label="AI Traffic Manager — visão geral"
            className="flex items-center gap-2 font-semibold tracking-tight"
          >
            <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <BarChart3 aria-hidden className="size-4" />
            </span>
            {!collapsed && <span className="truncate text-sm">AI Traffic Manager</span>}
          </Link>
        </div>
        <SidebarNav collapsed={collapsed} />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          className="mt-2 w-full"
        >
          {collapsed ? <ChevronsRight aria-hidden /> : <ChevronsLeft aria-hidden />}
        </Button>
      </aside>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[var(--z-overlay)] bg-foreground/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}
      <aside
        role="dialog"
        aria-modal={mobileOpen}
        aria-label="Menu de navegação"
        className={cn(
          "fixed inset-y-0 left-0 z-[var(--z-modal)] flex w-72 flex-col border-r border-border bg-sidebar p-4 shadow-lg transition-transform duration-200 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-8 flex items-center justify-between">
          <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 font-semibold">
            <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <BarChart3 aria-hidden className="size-4" />
            </span>
            AI Traffic Manager
          </Link>
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Fechar menu">
            <X aria-hidden />
          </Button>
        </div>
        <SidebarNav onNavigate={() => setMobileOpen(false)} />
        <p className="mt-4 border-t border-border pt-4 text-xs text-muted-foreground">
          {organizationName} · {role}
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          style={{ viewTransitionName: "app-header" }}
          className="sticky top-0 z-[var(--z-sticky)] flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6"
        >
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu aria-hidden />
          </Button>

          <button
            onClick={() => setSearchOpen(true)}
            className="hidden h-9 w-full max-w-xs items-center gap-2 rounded-sm border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-border-strong sm:flex"
            aria-label="Buscar página (atalho /)"
          >
            <Search aria-hidden className="size-4" />
            <span className="truncate">Buscar página...</span>
            <kbd className="ml-auto rounded-xs border border-border px-1.5 py-0.5 text-[10px] font-medium">/</kbd>
          </button>

          <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
            <OrgSwitcher organizations={organizations} activeId={organizationId} />
            <span className="hidden max-w-40 truncate xl:inline">{userEmail}</span>
            <ThemeToggle />
            <SignOutButton />
          </div>
        </header>

        {searchOpen && (
          <div
            className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center bg-foreground/40 px-4 pt-24 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Busca de páginas"
              className="w-full max-w-lg overflow-hidden rounded-lg border border-border bg-popover shadow-lg"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b border-border p-3">
                <Search aria-hidden className="size-4 text-muted-foreground" />
                <Input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && results[0]) {
                      router.push(results[0].href, { transitionTypes: ["nav-forward"] });
                      setSearchOpen(false);
                      setQuery("");
                    }
                  }}
                  placeholder="Buscar campanhas, insights, relatórios..."
                  aria-label="Buscar página"
                  className="border-0 shadow-none focus-visible:ring-0"
                />
                <Button variant="ghost" size="icon" onClick={() => setSearchOpen(false)} aria-label="Fechar busca">
                  <X aria-hidden />
                </Button>
              </div>
              <ul className="max-h-80 overflow-y-auto p-2">
                {results.length === 0 && (
                  <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nenhuma página encontrada.</li>
                )}
                {results.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      transitionTypes={["nav-forward"]}
                      onClick={() => { setSearchOpen(false); setQuery(""); }}
                      className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors hover:bg-accent"
                    >
                      <item.icon aria-hidden className="size-4 text-muted-foreground" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <main className="atm-animate-in mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
