"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SharkMark } from "@/components/brand/shark-mark";
import {
  ArrowLeft,
  Bell,
  ChevronsLeft,
  ChevronsRight,
  Command,
  Menu,
  Plus,
  Search,
  Wallet,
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
    <span className="atm-brand-gradient atm-hairline-top relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-sm text-primary-foreground shadow-sm">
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
  metaConnected = null,
}: {
  children: React.ReactNode;
  userEmail: string;
  organizationId: string;
  organizationName: string;
  role: string;
  organizations: OrganizationOption[];
  /** Status real da conexão Meta. null = ainda não consultado: nunca inventar. */
  metaConnected?: boolean | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [saldo, setSaldo] = useState<string | null>(null);
  const avatarRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const searchTriggerRef = useRef<HTMLElement | null>(null);
  const avatarTriggerRef = useRef<HTMLButtonElement>(null);

  /** Busca local e honesta: apenas páginas do menu, nenhuma entidade do banco. */
  const results = useMemo(() => {
    const items = navGroups.flatMap((group) => group.items);
    const term = query.trim().toLocaleLowerCase("pt-BR");
    return term ? items.filter((item) => item.label.toLocaleLowerCase("pt-BR").includes(term)) : items;
  }, [query]);

  const currentLabel =
    navGroups.flatMap((group) => group.items).find((item) => pathname === item.href)?.label ??
    "Painel";

  const metaLabel =
    metaConnected === true ? "Conectada" : metaConnected === false ? "Não conectada" : "Ver status";
  const metaTone =
    metaConnected === true ? "bg-primary" : metaConnected === false ? "bg-warning" : "bg-muted-foreground";
  const avatarInitial = userEmail.trim().charAt(0).toLocaleUpperCase("pt-BR") || "?";

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/credits", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("créditos indisponíveis");
        return response.json() as Promise<{ balance?: { balanceCents?: number } }>;
      })
      .then((data) => {
        const cents = data.balance?.balanceCents;
        setSaldo(
          typeof cents === "number"
            ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100)
            : "—",
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setSaldo("—");
      });
    return () => controller.abort();
  }, []);

  function openSearch(trigger?: HTMLElement | null) {
    searchTriggerRef.current = trigger ?? (document.activeElement as HTMLElement | null);
    setActiveIndex(0);
    setAvatarOpen(false);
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

  function closeAvatar() {
    setAvatarOpen(false);
    const trigger = avatarTriggerRef.current;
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
        } else if (avatarOpen) {
          event.preventDefault();
          closeAvatar();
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
      if (avatarRef.current && !avatarRef.current.contains(event.target as Node)) setAvatarOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [searchOpen, mobileOpen, avatarOpen]);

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

      {/* Sidebar desktop — 264px, colapsa para 72px */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-sidebar p-4 text-sidebar-foreground transition-[width] duration-200 lg:flex",
          collapsed ? "w-[72px]" : "w-[264px]",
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
        <SidebarNav collapsed={collapsed} />
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          {!collapsed && (
            <div className="rounded-sm border border-border bg-card p-3">
              <p className="atm-kicker text-muted-foreground">Organização ativa</p>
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
          "fixed inset-y-0 left-0 z-[var(--z-modal)] flex w-[264px] flex-col border-r border-border bg-sidebar p-4 shadow-lg transition-transform duration-200 lg:hidden",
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

          <div className="hidden min-w-0 flex-col xl:flex">
            <span className="atm-kicker text-muted-foreground">Área de trabalho</span>
            <span className="truncate text-sm font-medium">{currentLabel}</span>
          </div>

          <button
            onClick={(event) => openSearch(event.currentTarget)}
            className="ml-auto hidden h-9 w-full max-w-xs items-center gap-2 rounded-sm border border-input bg-card px-3 text-sm text-muted-foreground shadow-sm transition-colors hover:border-primary/40 lg:flex"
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

          <div className="flex shrink-0 items-center gap-2">
            {/* Selo Conta Meta — status só quando conhecido, nunca inventado. */}
            <Link
              href="/conta/meta"
              transitionTypes={["nav-forward"]}
              aria-label={`Conta Meta: ${metaLabel}. Gerenciar conexão.`}
              className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground transition-colors hover:border-primary/40 sm:inline-flex"
            >
              <span aria-hidden className={cn("size-2 rounded-full", metaTone)} />
              <span className="hidden md:inline">Conta Meta</span>
              <span className="text-muted-foreground">{metaLabel}</span>
            </Link>

            <Link
              href="/saldo"
              transitionTypes={["nav-forward"]}
              aria-label={`Saldo: ${saldo ?? "carregando"}. Abrir saldo e pagamentos.`}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs transition-colors hover:border-primary/40"
            >
              <Wallet aria-hidden className="size-3.5 text-primary" />
              <span className="atm-numeric font-medium" aria-busy={saldo === null}>
                {saldo ?? "—"}
              </span>
            </Link>

            <Link
              href="/settings/notificacoes"
              transitionTypes={["nav-forward"]}
              aria-label="Notificações"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
            >
              <Bell aria-hidden className="size-4" />
            </Link>

            <OrgSwitcher organizations={organizations} activeId={organizationId} />

            <div ref={avatarRef} className="relative">
              <button
                ref={avatarTriggerRef}
                type="button"
                onClick={() => setAvatarOpen((value) => !value)}
                aria-label="Abrir menu da conta"
                aria-haspopup="true"
                aria-expanded={avatarOpen}
                className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                {avatarInitial}
              </button>
              {avatarOpen && (
                <div className="atm-state-in absolute right-0 top-[calc(100%+10px)] z-[var(--z-modal)] w-64 rounded-md border border-border bg-popover p-2 shadow-md">
                  <p className="truncate px-2 py-2 text-xs text-muted-foreground" title={userEmail}>
                    {userEmail}
                  </p>
                  <div className="my-1 h-px bg-border" />
                  <Link
                    href="/boas-vindas?nova=1"
                    transitionTypes={["nav-forward"]}
                    onClick={() => setAvatarOpen(false)}
                    className="flex min-h-11 items-center gap-2 rounded-sm px-2 text-sm transition-colors hover:bg-surface-2"
                  >
                    <Plus aria-hidden className="size-4 text-primary" /> Nova organização
                  </Link>
                  <div className="flex items-center justify-between gap-2 px-2 py-1">
                    <span className="text-xs text-muted-foreground">Tema</span>
                    <ThemeToggle />
                  </div>
                  <SignOutButton />
                </div>
              )}
            </div>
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
              className="atm-state-in w-full max-w-lg overflow-hidden rounded-md border border-border bg-popover shadow-md"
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
                          "group flex min-h-11 items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors",
                          index === activeIndex ? "bg-primary-soft text-foreground" : "hover:bg-surface-2",
                        )}
                      >
                        <span className="flex size-8 items-center justify-center rounded-xs bg-primary-soft text-primary">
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
