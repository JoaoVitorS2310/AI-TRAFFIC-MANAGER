"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SharkMark } from "@/components/brand/shark-mark";
import {
  ArrowLeft,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Command,
  Menu,
  Plus,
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

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Mantém o foco dentro do diálogo enquanto ele estiver aberto. */
function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== "Tab" || !container) return;
  const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (item) => item.getClientRects().length > 0,
  );
  if (items.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="atm-brand-gradient relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl text-primary-foreground shadow-[0_6px_16px_-8px_var(--brand-glow)]">
      <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(255_255_255/0.18),transparent_55%)]" />
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-accent" />
      <SharkMark className={cn("relative", compact ? "size-4" : "size-[18px]")} />
    </span>
  );
}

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
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const productsRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const searchTriggerRef = useRef<HTMLElement | null>(null);

  /** Busca local e honesta: apenas páginas do menu, nenhuma entidade do banco. */
  const results = useMemo(() => {
    const items = navGroups.flatMap((group) => group.items);
    const term = query.trim().toLocaleLowerCase("pt-BR");
    return term ? items.filter((item) => item.label.toLocaleLowerCase("pt-BR").includes(term)) : items;
  }, [query]);

  const currentLabel =
    navGroups.flatMap((group) => group.items).find((item) => pathname === item.href)?.label ??
    "Painel";

  function openSearch(trigger?: HTMLElement | null) {
    searchTriggerRef.current = trigger ?? (document.activeElement as HTMLElement | null);
    setActiveIndex(0);
    setSearchOpen(true);
  }

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
    setActiveIndex(0);
    const trigger = searchTriggerRef.current;
    searchTriggerRef.current = null;
    if (trigger?.isConnected) requestAnimationFrame(() => trigger.focus());
  }

  function closeDrawer() {
    setMobileOpen(false);
    const trigger = menuTriggerRef.current;
    if (trigger?.isConnected) requestAnimationFrame(() => trigger.focus());
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (searchOpen) {
          event.preventDefault();
          closeSearch();
        } else if (mobileOpen) {
          event.preventDefault();
          closeDrawer();
        } else if (productsOpen) {
          setProductsOpen(false);
        }
        return;
      }
      if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA"].includes((event.target as HTMLElement).tagName)
      ) {
        event.preventDefault();
        openSearch();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
      if (searchOpen) keepFocusInside(event, dialogRef.current);
      if (mobileOpen) keepFocusInside(event, drawerRef.current);
    }
    function onPointerDown(event: PointerEvent) {
      if (productsRef.current && !productsRef.current.contains(event.target as Node)) setProductsOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [searchOpen, mobileOpen, productsOpen]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index - 1 + results.length) % results.length : 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(results.length - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) {
        router.push(target.href, { transitionTypes: ["nav-forward"] });
        closeSearch();
      }
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <a href="#conteudo-principal" className="atm-skip-link">
        Pular para o conteúdo principal
      </a>

      {/* Sidebar desktop */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-sidebar p-4 text-sidebar-foreground transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-72",
        )}
      >
        <div className={cn("mb-8 flex items-center", collapsed ? "justify-center" : "justify-between px-1")}>
          <Link
            href="/dashboard"
            transitionTypes={["nav-forward"]}
            aria-label="Shark Flow — visão geral"
            className="flex items-center gap-3 font-semibold tracking-tight"
          >
            <BrandMark />
            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-sm">Shark Flow</span>
                <span className="block text-[11px] font-normal text-muted-foreground">
                  Tráfego com correnteza clara
                </span>
              </span>
            )}
          </Link>
        </div>
        {!collapsed && (
          <div className="mb-6 flex items-center gap-2 rounded-xl bg-primary-soft px-3 py-2 text-xs text-primary">
            <span aria-hidden className="ctrl-signal size-1.5" />
            Sinais da operação
          </div>
        )}
        <SidebarNav collapsed={collapsed} />
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          {!collapsed && (
            <div className="rounded-lg border border-border bg-card/70 p-3">
              <p className="text-[11px] text-muted-foreground">Organização ativa</p>
              <p className="mt-1 truncate text-xs font-medium" title={organizationName}>{organizationName}</p>
              <p className="mt-0.5 text-[11px] capitalize text-muted-foreground">{role}</p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            aria-expanded={!collapsed}
            className="w-full"
          >
            {collapsed ? <ChevronsRight aria-hidden /> : <ChevronsLeft aria-hidden />}
          </Button>
          {!collapsed && (
            <div aria-hidden className="pointer-events-none overflow-hidden pt-2 opacity-[0.07]">
              <span className="atm-giant-wordmark !text-[2.6rem]">ATM</span>
            </div>
          )}
        </div>
      </aside>

      {/* Drawer mobile: inerte e fora da árvore de acessibilidade quando fechado */}
      <div
        className={cn(
          "fixed inset-0 z-[var(--z-overlay)] bg-foreground/40 backdrop-blur-sm transition-opacity duration-200 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => closeDrawer()}
        aria-hidden
      />
      <aside
        id="menu-mobile"
        ref={drawerRef}
        role="dialog"
        aria-modal={mobileOpen ? true : undefined}
        aria-label="Menu de navegação"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        tabIndex={-1}
        className={cn(
          "fixed inset-y-0 left-0 z-[var(--z-modal)] flex w-72 flex-col border-r border-border bg-sidebar p-4 shadow-lg transition-transform duration-200 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-8 flex items-center justify-between">
          <Link href="/dashboard" onClick={() => closeDrawer()} className="flex items-center gap-3 font-semibold">
            <BrandMark />
            Shark Flow
          </Link>
          <Button variant="ghost" size="icon" onClick={() => closeDrawer()} aria-label="Fechar menu">
            <X aria-hidden />
          </Button>
        </div>
        <SidebarNav onNavigate={() => closeDrawer()} />
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span className="truncate" title={organizationName}>{organizationName}</span>
          <span className="shrink-0 capitalize">{role}</span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          style={{ viewTransitionName: "app-header" }}
          className="relative sticky top-0 z-[var(--z-sticky)] flex h-16 items-center gap-3 border-b border-border bg-background/70 px-4 backdrop-blur-xl sm:px-6"
        >
          <Button
            ref={menuTriggerRef}
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
            aria-expanded={mobileOpen}
            aria-controls="menu-mobile"
          >
            <Menu aria-hidden />
          </Button>

          <div className="hidden min-w-0 flex-col lg:flex">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Área de trabalho</span>
            <span className="truncate text-sm font-medium">{currentLabel}</span>
          </div>

          <div ref={productsRef} className="relative hidden lg:block">
            <button
              type="button"
              aria-expanded={productsOpen}
              aria-haspopup="true"
              onClick={() => setProductsOpen((value) => !value)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:-translate-y-px "
            >
              Produtos
              <ChevronDown aria-hidden className={cn("size-3.5 transition-transform duration-200", productsOpen && "rotate-180")} />
            </button>
            {productsOpen && (
              <div className="atm-state-in absolute left-0 top-[calc(100%+10px)] z-50 w-[340px] rounded-xl border border-border bg-popover p-2 shadow-lg">
                {navGroups.map((group) => (
                  <div key={group.label} className="p-1">
                    <p className="atm-kicker px-2 py-1 !text-[10px]">{group.label}</p>
                    {group.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        transitionTypes={["nav-forward"]}
                        onClick={() => setProductsOpen(false)}
                        className="flex items-center gap-3 rounded-lg p-2.5 transition-colors hover:-translate-y-px"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                          <item.icon aria-hidden className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{item.label}</span>
                          <span className="block text-xs text-muted-foreground">{group.label}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={(event) => openSearch(event.currentTarget)}
            className="ml-auto hidden h-9 w-full max-w-xs items-center gap-2 rounded-md border border-input bg-card px-3 text-sm text-muted-foreground shadow-sm transition-all lg:flex"
            aria-label="Buscar página do painel (atalho /)"
            aria-haspopup="dialog"
          >
            <Search aria-hidden className="size-4" />
            <span className="truncate">Buscar páginas do painel...</span>
            <span className="ml-auto flex items-center gap-0.5 rounded-xs border border-border px-1.5 py-0.5 text-[10px] font-medium">
              <Command aria-hidden className="size-2.5" /> K
            </span>
          </button>

          <Button
            variant="ghost"
            size="icon"
            className="ml-auto lg:hidden"
            onClick={(event) => openSearch(event.currentTarget)}
            aria-label="Buscar página do painel"
            aria-haspopup="dialog"
          >
            <Search aria-hidden />
          </Button>

          <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
            <Link
              href="/boas-vindas?nova=1"
              transitionTypes={["nav-forward"]}
              className="hidden items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs transition-colors hover:-translate-y-px  sm:inline-flex"
              title="Criar outra organização"
            >
              <Plus aria-hidden className="size-3.5" /> Nova organização
            </Link>
            <OrgSwitcher organizations={organizations} activeId={organizationId} />
            <span className="hidden max-w-40 truncate xl:inline">{userEmail}</span>
            <ThemeToggle />
            <SignOutButton />
          </div>

          <span aria-hidden className="atm-scroll-progress pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-sky" />
        </header>

        {searchOpen && (
          <div
            className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center bg-foreground/40 px-4 pt-24 backdrop-blur-sm"
            onClick={() => closeSearch()}
            role="presentation"
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Busca de páginas do painel"
              tabIndex={-1}
              className="atm-state-in w-full max-w-lg overflow-hidden rounded-xl border border-border bg-popover shadow-lg"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b border-border p-3">
                <Search aria-hidden className="size-4 text-muted-foreground" />
                <Input
                  ref={inputRef}
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={onSearchKeyDown}
                  role="combobox"
                  aria-expanded
                  aria-controls="atm-search-results"
                  aria-autocomplete="list"
                  aria-activedescendant={results.length ? `atm-search-option-${activeIndex}` : undefined}
                  placeholder="Buscar páginas do painel..."
                  aria-label="Buscar páginas do painel"
                  className="border-0 shadow-none focus-visible:ring-0"
                />
                <Button variant="ghost" size="icon" onClick={() => closeSearch()} aria-label="Fechar busca">
                  <X aria-hidden />
                </Button>
              </div>
              <ul id="atm-search-results" role="listbox" aria-label="Páginas do painel" className="max-h-80 overflow-y-auto p-2">
                {results.length === 0 ? (
                  <li className="px-3 py-6 text-center text-sm text-muted-foreground" role="status">
                    Nenhuma página do painel corresponde a “{query.trim()}”.
                  </li>
                ) : (
                  results.map((item, index) => (
                    <li
                      key={item.href}
                      id={`atm-search-option-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                    >
                      <Link
                        href={item.href}
                        transitionTypes={["nav-forward"]}
                        tabIndex={-1}
                        onClick={() => closeSearch()}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={cn(
                          "group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                          index === activeIndex ? "bg-primary-soft text-foreground" : "hover:-translate-y-px",
                        )}
                      >
                        <span className="flex size-8 items-center justify-center rounded-sm bg-primary-soft text-primary">
                          <item.icon aria-hidden className="size-4" />
                        </span>
                        <span className="font-medium">{item.label}</span>
                        <ArrowLeft aria-hidden className="ml-auto size-3.5 rotate-180 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))
                )}
              </ul>
              <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
                Busca por nome das páginas do menu · ↑↓ navegar · Enter abrir · Esc fechar
              </p>
            </div>
          </div>
        )}

        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="atm-ambient atm-fade-in dash-enter mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
