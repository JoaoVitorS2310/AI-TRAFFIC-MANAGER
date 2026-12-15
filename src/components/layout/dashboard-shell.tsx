"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MotionConfig, motion } from "framer-motion";
import { SharkMark } from "@/components/brand/shark-mark";
import {
  Bell,
  ChevronsLeft,
  ChevronsRight,
  Command,
  Menu,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarNav, accountLinks, currentPageLabel, navGroups } from "./sidebar-nav";
import { OrgSwitcher } from "@/components/auth/org-switcher";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

type OrganizationOption = { id: string; name: string };

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const DRAWER_SPRING = { type: "spring", stiffness: 380, damping: 34, mass: 0.9 } as const;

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

export function DashboardShell({
  children,
  userEmail,
  organizationId,
  organizationName,
  organizations,
  metaConnected = null,
}: {
  children: React.ReactNode;
  userEmail: string;
  organizationId: string;
  organizationName: string;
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
  const avatarRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const searchTriggerRef = useRef<HTMLElement | null>(null);
  const avatarTriggerRef = useRef<HTMLButtonElement>(null);

  /** Busca local e honesta: apenas páginas do menu, nenhuma entidade do banco. */
  const results = useMemo(() => {
    const items = [...navGroups.flatMap((group) => group.items), ...accountLinks];
    const term = query.trim().toLocaleLowerCase("pt-BR");
    return term
      ? items.filter((item) => item.label.toLocaleLowerCase("pt-BR").includes(term))
      : items;
  }, [query]);

  const metaPill =
    metaConnected === true
      ? { label: "Meta conectada", dot: "bg-success" }
      : metaConnected === false
        ? { label: "Meta não conectada", dot: "bg-warning" }
        : { label: "Ver status", dot: "bg-muted-foreground" };

  const avatarInitial = userEmail.trim().charAt(0).toLocaleUpperCase("pt-BR") || "?";
  const pageLabel = currentPageLabel(pathname);

  // A troca de rota leva o leitor de tela ao título da nova página e fecha
  // qualquer sobreposição que tenha iniciado a navegação. O observer cobre o
  // intervalo em que o React troca o conteúdo antigo pelo novo: se o título
  // focado for substituído, o próximo recebe o foco.
  useEffect(() => {
    setMobileOpen(false);
    setAvatarOpen(false);
    const main = mainRef.current;
    function focusHeading() {
      const heading = mainRef.current?.querySelector<HTMLElement>("h1");
      if (!heading) return;
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
    const frame = requestAnimationFrame(focusHeading);
    const observer = main ? new MutationObserver(focusHeading) : null;
    if (main) observer?.observe(main, { childList: true, subtree: true });
    const timer = setTimeout(() => observer?.disconnect(), 700);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [pathname]);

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
      if (avatarRef.current && !avatarRef.current.contains(event.target as Node))
        setAvatarOpen(false);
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

  // O foco entra no menu ao abrir; a armadilha de Tab faz o resto.
  useEffect(() => {
    if (mobileOpen) drawerRef.current?.focus();
  }, [mobileOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) =>
        results.length ? (index - 1 + results.length) % results.length : 0,
      );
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
        router.push(target.href);
        closeSearch();
      }
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-background text-foreground">
        <a href="#conteudo-principal" className="atm-skip-link">
          Pular para o conteúdo principal
        </a>

        {/* Menu fixo do desktop: 268px, colapsa para 76px */}
        <aside
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-sidebar p-4 text-sidebar-foreground transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex",
            collapsed ? "w-[76px]" : "w-[268px]",
          )}
        >
          <div className={cn("mb-6 flex flex-col gap-3", collapsed && "items-center")}>
            <Link
              href="/dashboard"
              aria-label="Shark Flow, abrir o resumo"
              title={collapsed ? "Shark Flow" : undefined}
              className={cn(
                "flex min-w-0 items-center gap-3 rounded-[10px]",
                collapsed && "justify-center",
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-primary text-primary-foreground">
                <SharkMark className="size-5" />
              </span>
              {!collapsed && (
                <span className="min-w-0 truncate text-[0.9375rem] font-semibold leading-tight">
                  Shark Flow
                </span>
              )}
            </Link>
            {!collapsed && (
              <div className="[&>select]:w-full [&>select]:max-w-none">
                <OrgSwitcher organizations={organizations} activeId={organizationId} />
              </div>
            )}
          </div>

          <SidebarNav collapsed={collapsed} indicatorId="sidebar-active" />

          <div className={cn("mt-3 border-t border-border pt-3", collapsed && "flex flex-col items-center gap-2")}>
            {collapsed ? (
              <>
                <Link
                  href="/settings"
                  aria-label={`Conta de ${userEmail}. Abrir configurações.`}
                  title={userEmail}
                  className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-[0.9375rem] font-semibold text-primary transition-colors duration-[120ms] hover:bg-primary hover:text-primary-foreground"
                >
                  {avatarInitial}
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCollapsed(false)}
                  aria-label="Expandir menu"
                  aria-expanded={false}
                >
                  <ChevronsRight aria-hidden />
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/settings"
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] px-1 text-[0.875rem] text-muted-foreground transition-colors duration-[120ms] hover:text-foreground"
                  title={userEmail}
                >
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[0.875rem] font-semibold text-primary"
                  >
                    {avatarInitial}
                  </span>
                  <span className="truncate">{userEmail}</span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCollapsed(true)}
                  aria-label="Recolher menu"
                  aria-expanded
                  className="shrink-0"
                >
                  <ChevronsLeft aria-hidden />
                </Button>
              </div>
            )}
          </div>
        </aside>

        {/* Cortina do menu mobile */}
        <motion.div
          aria-hidden
          initial={false}
          animate={{ opacity: mobileOpen ? 1 : 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => closeDrawer()}
          style={{ pointerEvents: mobileOpen ? "auto" : "none" }}
          className="fixed inset-0 z-[var(--z-overlay)] bg-background/70 backdrop-blur-sm lg:hidden"
        />

        {/* Drawer mobile: inerte e fora da árvore de acessibilidade quando fechado */}
        <motion.aside
          id="menu-mobile"
          ref={drawerRef}
          role="dialog"
          aria-modal={mobileOpen ? true : undefined}
          aria-label="Menu de navegação"
          aria-hidden={!mobileOpen}
          inert={!mobileOpen}
          tabIndex={-1}
          initial={false}
          animate={{ x: mobileOpen ? 0 : "-100%" }}
          transition={DRAWER_SPRING}
          className="fixed inset-y-0 left-0 z-[var(--z-modal)] flex w-[288px] max-w-[88vw] flex-col overflow-y-auto border-r border-border bg-sidebar p-4 text-sidebar-foreground lg:hidden"
        >
          <div className="mb-6 flex items-center justify-between gap-3">
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex min-w-0 items-center gap-3 rounded-[10px]"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-primary text-primary-foreground">
                <SharkMark className="size-5" />
              </span>
              <span className="truncate text-[0.9375rem] font-semibold leading-tight">
                Shark Flow
              </span>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => closeDrawer()}
              aria-label="Fechar menu"
            >
              <X aria-hidden />
            </Button>
          </div>

          <div className="mb-5 [&>select]:w-full [&>select]:max-w-none">
            <OrgSwitcher organizations={organizations} activeId={organizationId} />
          </div>

          <SidebarNav indicatorId="drawer-active" onNavigate={() => setMobileOpen(false)} />

          <div className="mt-4 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-[0.875rem] text-muted-foreground" title={userEmail}>
                {userEmail}
              </span>
              <SignOutButton />
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-[0.875rem] text-muted-foreground">Tema</span>
              <ThemeToggle />
            </div>
          </div>
        </motion.aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-[var(--z-sticky)] flex h-16 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6 lg:gap-3 lg:px-8">
            <Button
              ref={menuTriggerRef}
              variant="ghost"
              size="icon"
              className="-ml-2 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={mobileOpen}
              aria-controls="menu-mobile"
            >
              <Menu aria-hidden />
            </Button>

            {/* Celular: título curto da página atual */}
            <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium lg:hidden">
              {pageLabel}
            </p>

            {/* Desktop: contexto discreto à esquerda */}
            <p
              className="hidden max-w-[16rem] truncate text-[0.875rem] leading-5 text-muted-foreground lg:block"
              title={organizationName}
            >
              {organizationName}
            </p>

            {/* Desktop: abre a paleta de páginas */}
            <button
              type="button"
              onClick={(event) => openSearch(event.currentTarget)}
              aria-keyshortcuts="Control+K Meta+K /"
              aria-haspopup="dialog"
              className="ml-auto hidden h-11 min-w-0 max-w-[400px] flex-1 items-center gap-2.5 rounded-[10px] border border-input bg-surface-2 px-3 text-left text-[0.9375rem] text-muted-foreground transition-colors duration-[120ms] hover:border-primary/50 hover:text-foreground lg:flex"
            >
              <Search aria-hidden className="size-[18px] shrink-0" />
              <span className="truncate">Buscar no painel</span>
              <kbd
                aria-hidden
                className="ml-auto flex shrink-0 items-center gap-0.5 rounded-[6px] border border-border px-1.5 py-0.5 text-[0.75rem] font-medium"
              >
                <Command className="size-3" />K
              </kbd>
            </button>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={(event) => openSearch(event.currentTarget)}
                aria-label="Buscar no painel"
                aria-haspopup="dialog"
              >
                <Search aria-hidden />
              </Button>

              {/* Status da conexão Meta: só o que é real, nunca inventado. */}
              <Link
                href="/conta/meta"
                aria-label={`Conexão com a Meta: ${metaPill.label}. Abrir conexões.`}
                className="hidden h-11 items-center gap-2 rounded-full border border-border bg-card px-3 text-[0.875rem] text-foreground transition-colors duration-[120ms] hover:border-primary/50 md:inline-flex"
              >
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", metaPill.dot)} />
                {metaPill.label}
              </Link>

              <Link
                href="/settings/notificacoes"
                aria-label="Notificações"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-[120ms] hover:bg-surface-2 hover:text-foreground"
              >
                <Bell aria-hidden className="size-5" />
              </Link>

              <div ref={avatarRef} className="relative">
                <button
                  ref={avatarTriggerRef}
                  type="button"
                  onClick={() => setAvatarOpen((value) => !value)}
                  aria-label="Abrir menu da conta"
                  aria-haspopup="true"
                  aria-expanded={avatarOpen}
                  className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-[0.9375rem] font-semibold text-primary transition-colors duration-[120ms] hover:bg-primary hover:text-primary-foreground"
                >
                  {avatarInitial}
                </button>
                {avatarOpen && (
                  <div className="atm-state-in absolute right-0 top-[calc(100%+8px)] z-[var(--z-modal)] w-[17.5rem] overflow-hidden rounded-[16px] border border-border bg-popover p-2 shadow-lg">
                    <div className="flex items-center gap-3 px-2 py-2">
                      <span
                        aria-hidden
                        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[0.875rem] font-semibold text-primary"
                      >
                        {avatarInitial}
                      </span>
                      <p
                        className="min-w-0 flex-1 truncate text-[0.875rem] leading-5 text-muted-foreground"
                        title={userEmail}
                      >
                        {userEmail}
                      </p>
                    </div>
                    <div className="my-1 h-px bg-border" />
                    {accountLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setAvatarOpen(false)}
                        className="flex min-h-11 items-center gap-3 rounded-[10px] px-2 text-[0.9375rem] transition-colors duration-[120ms] hover:bg-surface-2"
                      >
                        <item.icon aria-hidden className="size-[18px] text-muted-foreground" />
                        {item.label}
                      </Link>
                    ))}
                    <div className="my-1 h-px bg-border" />
                    <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                      <span className="text-[0.875rem] text-muted-foreground">Tema</span>
                      <ThemeToggle />
                    </div>
                    <div className="mt-1 border-t border-border pt-1">
                      <SignOutButton />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {searchOpen && (
            <div
              className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center bg-background/70 px-4 pt-[12vh] backdrop-blur-sm"
              onClick={() => closeSearch()}
              role="presentation"
            >
              <motion.div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-label="Buscar no painel"
                tabIndex={-1}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="w-full max-w-[34rem] overflow-hidden rounded-[16px] border border-border bg-popover shadow-lg"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center gap-3 border-b border-border px-4">
                  <Search aria-hidden className="size-[18px] shrink-0 text-muted-foreground" />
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
                    aria-activedescendant={
                      results.length ? `atm-search-option-${activeIndex}` : undefined
                    }
                    placeholder="Buscar no painel"
                    aria-label="Buscar no painel"
                    className="h-12 rounded-none border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => closeSearch()}
                    aria-label="Fechar busca"
                  >
                    <X aria-hidden />
                  </Button>
                </div>
                <ul
                  id="atm-search-results"
                  role="listbox"
                  aria-label="Páginas do painel"
                  className="max-h-[60vh] overflow-y-auto p-2"
                >
                  {results.length === 0 ? (
                    <li
                      className="px-3 py-6 text-center text-[0.9375rem] text-muted-foreground"
                      role="status"
                    >
                      Nenhuma página corresponde a “{query.trim()}”.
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
                          tabIndex={-1}
                          onClick={() => closeSearch()}
                          onMouseEnter={() => setActiveIndex(index)}
                          className={cn(
                            "flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-[0.9375rem] transition-colors duration-[120ms]",
                            index === activeIndex
                              ? "bg-primary-soft text-foreground"
                              : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                          )}
                        >
                          <item.icon
                            aria-hidden
                            className={cn(
                              "size-[18px] shrink-0",
                              index === activeIndex ? "text-primary" : "text-muted-foreground",
                            )}
                          />
                          <span className="truncate font-medium">{item.label}</span>
                        </Link>
                      </li>
                    ))
                  )}
                </ul>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border px-4 py-3 text-[0.875rem] text-muted-foreground">
                  <span>Busca pelos nomes do menu.</span>
                  <span>Enter abre, Esc fecha.</span>
                </p>
              </motion.div>
            </div>
          )}

          <main
            ref={mainRef}
            id="conteudo-principal"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          >
            {children}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
