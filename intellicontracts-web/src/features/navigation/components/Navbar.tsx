"use client";

import { useState, useEffect, useRef } from "react";
import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  ChevronDown,
  KeyRound,
  LogOut,
  Plus,
  FileText,
  ShieldCheck,
  GitBranch,
  PenTool,
  Wallet,
  Globe,
  Cloud,
  Wrench,
  Lock,
  Scale,
  Database,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuthStore } from "@/features/auth/stores/auth-store";
import { LanguageSwitcher } from "@/shared/components/LanguageSwitcher";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { useI18n } from "@/shared/i18n/i18n-context";
import { BrandLogo } from "@/shared/components/BrandLogo";

type OpenMenu = "product" | "templates" | "trust" | "account" | null;

interface NavDropdownItem {
  readonly id: string;
  readonly href: string;
  readonly icon: LucideIcon;
  readonly title: string;
  readonly desc: string;
  readonly sectionId?: string;
  readonly templateKey?: string;
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const isEs = locale === "es";
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const navRef = useRef<HTMLElement>(null);
  const { user, isAuthenticated, initialize, clearAuth } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    const handlePointerDown = (event: Event) => {
      if (
        navRef.current &&
        event.target instanceof Node &&
        !navRef.current.contains(event.target)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const closeAll = () => {
    setOpenMenu(null);
    setIsMobileMenuOpen(false);
  };

  const toggleMenu = (menu: Exclude<OpenMenu, null>) => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const getScrollBehavior = (): ScrollBehavior =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

  const handleHomeClick = (event: MouseEvent<HTMLAnchorElement>) => {
    closeAll();
    if (pathname === "/") {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      window.history.replaceState(null, "", "/");
    }
  };

  const handleItemClick = (
    event: MouseEvent<HTMLAnchorElement>,
    item: NavDropdownItem,
  ) => {
    closeAll();
    if (pathname === "/" && item.sectionId) {
      const target = document.getElementById(item.sectionId);
      if (target) {
        event.preventDefault();
        if (item.templateKey) {
          window.dispatchEvent(
            new CustomEvent("intellicontracts:select-template", {
              detail: item.templateKey,
            }),
          );
          window.history.replaceState(
            null,
            "",
            `/?template=${item.templateKey}#${item.sectionId}`,
          );
        } else {
          window.history.replaceState(null, "", `/#${item.sectionId}`);
        }
        target.scrollIntoView({
          behavior: getScrollBehavior(),
          block: "start",
        });
      }
    }
  };

  const productItems: readonly NavDropdownItem[] = isEs
    ? [
        {
          id: "interactive-simulator",
          href: "/how-it-works",
          icon: FileText,
          title: "Simulador interactivo",
          desc: "Prueba paso a paso cómo se construye, protege y sella un contrato con hash SHA-256 en vivo.",
        },
        {
          id: "stage-payments",
          href: "/#pagos",
          sectionId: "pagos",
          icon: Wallet,
          title: "Pagos por etapa",
          desc: "Divide el proyecto en hitos claros y entrega el código recién cuando se confirma cada pago.",
        },
        {
          id: "scope-control",
          href: "/#cambios",
          sectionId: "cambios",
          icon: GitBranch,
          title: "Cambios con aprobación",
          desc: "Cualquier pedido extra fuera de presupuesto requiere acuerdo previo antes de desarrollarse.",
        },
        {
          id: "browser-signing",
          href: "/#firma",
          sectionId: "firma",
          icon: PenTool,
          title: "Firma en tu navegador",
          desc: "Firma contratos en segundos desde cualquier dispositivo, sin imprimir ni escanear documentos.",
        },
      ]
    : [
        {
          id: "interactive-simulator",
          href: "/how-it-works",
          icon: FileText,
          title: "Interactive simulator",
          desc: "Walk through how a contract is drafted, protected, and sealed with a live SHA-256 hash.",
        },
        {
          id: "stage-payments",
          href: "/#pagos",
          sectionId: "pagos",
          icon: Wallet,
          title: "Stage-by-stage payments",
          desc: "Break each project into clear milestones and hand over code only after payment clears.",
        },
        {
          id: "scope-control",
          href: "/#cambios",
          sectionId: "cambios",
          icon: GitBranch,
          title: "Approved scope changes",
          desc: "Every extra request outside the original budget requires both parties to agree first.",
        },
        {
          id: "browser-signing",
          href: "/#firma",
          sectionId: "firma",
          icon: PenTool,
          title: "Sign in your browser",
          desc: "Sign agreements in seconds from any device, with no printing or scanning required.",
        },
      ];

  const templateItems: readonly NavDropdownItem[] = isEs
    ? [
        {
          id: "tpl-fullstack",
          href: "/?template=fullstack#templates",
          sectionId: "templates",
          templateKey: "fullstack",
          icon: Globe,
          title: "Desarrollo Web & Apps",
          desc: "Proyectos fullstack, APIs y aplicaciones móviles con hitos de entrega y retención de código.",
        },
        {
          id: "tpl-devops",
          href: "/?template=devops#templates",
          sectionId: "templates",
          templateKey: "devops",
          icon: Cloud,
          title: "Cloud & DevOps",
          desc: "Infraestructura, pipelines CI/CD y despliegues en la nube con alcance y entregables medibles.",
        },
        {
          id: "tpl-sla",
          href: "/?template=sla#templates",
          sectionId: "templates",
          templateKey: "sla",
          icon: Wrench,
          title: "Mantenimiento & SLA",
          desc: "Soporte continuo con horarios, tiempos de respuesta y límites claros de horas mensuales.",
        },
      ]
    : [
        {
          id: "tpl-fullstack",
          href: "/?template=fullstack#templates",
          sectionId: "templates",
          templateKey: "fullstack",
          icon: Globe,
          title: "Web & Mobile Development",
          desc: "Fullstack apps, APIs, and mobile builds with stage deliveries and source code holdback.",
        },
        {
          id: "tpl-devops",
          href: "/?template=devops#templates",
          sectionId: "templates",
          templateKey: "devops",
          icon: Cloud,
          title: "Cloud & DevOps",
          desc: "Cloud infrastructure, CI/CD pipelines, and deployments with clear, measurable scope.",
        },
        {
          id: "tpl-sla",
          href: "/?template=sla#templates",
          sectionId: "templates",
          templateKey: "sla",
          icon: Wrench,
          title: "Maintenance & SLA",
          desc: "Ongoing support with clear schedules, response times, and monthly hour limits.",
        },
      ];

  const trustItems: readonly NavDropdownItem[] = isEs
    ? [
        {
          id: "trust-privacy",
          href: "/privacy",
          icon: Lock,
          title: "Privacidad",
          desc: "Qué datos guardamos y cómo mantenemos confidenciales tus contratos, clientes y precios.",
        },
        {
          id: "trust-terms",
          href: "/terms",
          icon: Scale,
          title: "Términos de uso",
          desc: "Condiciones claras de servicio, responsabilidades de cada parte y reglas de la plataforma.",
        },
        {
          id: "trust-gdpr",
          href: "/gdpr",
          icon: Database,
          title: "Protección de datos",
          desc: "Cómo exportar, corregir o eliminar definitivamente tu información cuando lo necesites.",
        },
      ]
    : [
        {
          id: "trust-privacy",
          href: "/privacy",
          icon: Lock,
          title: "Privacy",
          desc: "What we store and how your agreements, clients, and pricing remain confidential.",
        },
        {
          id: "trust-terms",
          href: "/terms",
          icon: Scale,
          title: "Terms of use",
          desc: "Plain-language service rules, party responsibilities, and platform guidelines.",
        },
        {
          id: "trust-gdpr",
          href: "/gdpr",
          icon: Database,
          title: "Data protection",
          desc: "How to export, update, or permanently delete your personal data whenever you want.",
        },
      ];

  const activeMegaItems: readonly NavDropdownItem[] | null =
    openMenu === "product"
      ? productItems
      : openMenu === "templates"
        ? templateItems
        : openMenu === "trust"
          ? trustItems
          : null;

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 bg-canvas/95 border-b border-border transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-6">
        <Link
          href="/"
          onClick={handleHomeClick}
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust rounded-md shrink-0"
        >
          <BrandLogo />
          <span className="font-semibold text-base tracking-tight text-ink whitespace-nowrap">
            IntelliContracts
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-ink-muted">
          {isAuthenticated ? (
            <>
              <Link
                href="/contracts"
                onClick={closeAll}
                className="hover:text-ink transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:text-ink"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.nav.contracts}</span>
              </Link>
              <Link
                href="/contracts/new"
                onClick={closeAll}
                className="hover:text-ink transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:text-ink"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.nav.newContract}</span>
              </Link>
              <button
                type="button"
                onClick={() => toggleMenu("templates")}
                aria-expanded={openMenu === "templates"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:text-ink ${
                  openMenu === "templates" ? "text-ink" : "hover:text-ink"
                }`}
              >
                <span>{isEs ? "Plantillas" : "Templates"}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openMenu === "templates" ? "rotate-180 text-ink" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              <Link
                href="/verify"
                onClick={closeAll}
                className="hover:text-ink transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:text-ink"
              >
                <span>{isEs ? "Verificar" : "Verify"}</span>
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => toggleMenu("product")}
                aria-expanded={openMenu === "product"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:text-ink ${
                  openMenu === "product" ? "text-ink" : "hover:text-ink"
                }`}
              >
                <span>{isEs ? "Producto" : "Product"}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openMenu === "product" ? "rotate-180 text-ink" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => toggleMenu("templates")}
                aria-expanded={openMenu === "templates"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:text-ink ${
                  openMenu === "templates" ? "text-ink" : "hover:text-ink"
                }`}
              >
                <span>{isEs ? "Plantillas" : "Templates"}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openMenu === "templates" ? "rotate-180 text-ink" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <Link
                href="/verify"
                onClick={closeAll}
                className="hover:text-ink transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:text-ink"
              >
                <span>{isEs ? "Verificar" : "Verify"}</span>
              </Link>

              <button
                type="button"
                onClick={() => toggleMenu("trust")}
                aria-expanded={openMenu === "trust"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:text-ink ${
                  openMenu === "trust" ? "text-ink" : "hover:text-ink"
                }`}
              >
                <span>{isEs ? "Confianza" : "Trust"}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openMenu === "trust" ? "rotate-180 text-ink" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <ThemeToggle />
          <LanguageSwitcher />
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu("account")}
                aria-expanded={openMenu === "account"}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 h-8 px-3 rounded-md border border-border bg-surface hover:bg-surface-elevated text-xs font-medium text-ink whitespace-nowrap transition-colors cursor-pointer"
              >
                <span className="max-w-[140px] truncate">{user.fullName}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-150 ${
                    openMenu === "account" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === "account" && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-3 w-56 rounded-xl bg-surface border border-border p-1.5 shadow-elevated animate-fade-in-up"
                >
                  <Link
                    href="/settings/security"
                    role="menuitem"
                    onClick={closeAll}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
                  >
                    <ShieldCheck
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {isEs ? "Seguridad y acceso" : "Security & access"}
                    </span>
                  </Link>
                  <Link
                    href="/settings/keys"
                    role="menuitem"
                    onClick={closeAll}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
                  >
                    <KeyRound
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.nav.keys}</span>
                  </Link>
                  <div className="my-1 border-t border-border-subtle" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      clearAuth();
                      closeAll();
                      router.push("/login");
                    }}
                    className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 hover:bg-surface-elevated transition-colors cursor-pointer"
                  >
                    <LogOut
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.nav.signOut}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3.5">
              <Link
                href="/login"
                onClick={closeAll}
                className="text-[13px] font-medium text-ink-muted hover:text-ink whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:text-ink"
              >
                {t.auth.signInBtn}
              </Link>
              <Link
                href="/register"
                onClick={closeAll}
                className="h-8 px-3.5 rounded-md bg-primary hover:bg-primary-hover text-primary-ink text-xs font-medium whitespace-nowrap transition-colors inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                {t.auth.signUpBtn}
              </Link>
            </div>
          )}
        </div>

        <div className="lg:hidden flex items-center">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={isMobileMenuOpen ? t.nav.menuClose : t.nav.menuOpen}
            className="p-2 rounded-md text-ink-muted hover:text-ink hover:bg-surface transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {activeMegaItems && (
        <div
          role="menu"
          className="hidden lg:block absolute inset-x-0 top-full border-b border-border bg-surface shadow-elevated animate-fade-in-up"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-3 divide-x divide-border-subtle">
            {activeMegaItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  role="menuitem"
                  onClick={(event) => handleItemClick(event, item)}
                  className="flex items-start gap-3.5 px-6 first:pl-0 last:pr-0 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-canvas-subtle border border-border group-hover:border-ink-muted/50 flex items-center justify-center text-ink-muted group-hover:text-ink shrink-0 transition-colors">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-ink transition-colors">
                      {item.title}
                    </span>
                    <span className="block text-xs text-ink-muted mt-0.5 leading-relaxed">
                      {item.desc}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {isMobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden border-t border-border bg-canvas-subtle px-4 pt-3 pb-6 space-y-4 max-h-[calc(100vh-3.5rem)] overflow-y-auto"
        >
          <nav className="flex flex-col space-y-4 text-sm font-medium text-ink-muted">
            {isAuthenticated ? (
              <div className="space-y-1">
                <Link
                  href="/contracts"
                  onClick={closeAll}
                  className="min-h-[44px] px-3 rounded-md hover:bg-surface hover:text-ink transition-colors flex items-center gap-2.5"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.nav.contracts}</span>
                </Link>
                <Link
                  href="/contracts/new"
                  onClick={closeAll}
                  className="min-h-[44px] px-3 rounded-md hover:bg-surface hover:text-ink transition-colors flex items-center gap-2.5"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.nav.newContract}</span>
                </Link>
                <Link
                  href="/verify"
                  onClick={closeAll}
                  className="min-h-[44px] px-3 rounded-md hover:bg-surface hover:text-ink transition-colors flex items-center"
                >
                  <span>{isEs ? "Verificar" : "Verify"}</span>
                </Link>
                <Link
                  href="/settings/security"
                  onClick={closeAll}
                  className="min-h-[44px] px-3 rounded-md hover:bg-surface hover:text-ink transition-colors flex items-center gap-2.5"
                >
                  <ShieldCheck
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {isEs ? "Seguridad y acceso" : "Security & access"}
                  </span>
                </Link>
                <Link
                  href="/settings/keys"
                  onClick={closeAll}
                  className="min-h-[44px] px-3 rounded-md hover:bg-surface hover:text-ink transition-colors flex items-center gap-2.5"
                >
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.nav.keys}</span>
                </Link>
              </div>
            ) : (
              <>
                {[
                  {
                    label: isEs ? "Producto" : "Product",
                    items: productItems,
                  },
                  {
                    label: isEs ? "Plantillas" : "Templates",
                    items: templateItems,
                  },
                  {
                    label: isEs ? "Confianza" : "Trust",
                    items: trustItems,
                  },
                ].map((group) => (
                  <div key={group.label} className="space-y-1.5">
                    <p className="px-3 text-[11px] uppercase tracking-wider text-ink-faint font-medium">
                      {group.label}
                    </p>
                    <div className="rounded-xl bg-surface border border-border divide-y divide-border-subtle overflow-hidden">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            onClick={(event) => handleItemClick(event, item)}
                            className="flex items-start gap-3 px-3.5 py-3 hover:bg-surface-elevated transition-colors"
                          >
                            <div className="w-7 h-7 rounded-md bg-canvas-subtle border border-border flex items-center justify-center text-ink-muted shrink-0 mt-0.5">
                              <Icon
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="block text-xs font-semibold text-ink">
                                {item.title}
                              </span>
                              <span className="block text-[11px] text-ink-muted mt-0.5 leading-snug">
                                {item.desc}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <Link
                  href="/verify"
                  onClick={closeAll}
                  className="min-h-[44px] px-3.5 rounded-xl bg-surface border border-border hover:bg-surface-elevated hover:text-ink transition-colors flex items-center justify-between text-xs font-semibold text-ink"
                >
                  <span>
                    {isEs ? "Verificar un contrato" : "Verify a contract"}
                  </span>
                </Link>
              </>
            )}
          </nav>

          <div className="border-t border-border pt-3 flex items-center justify-between px-3">
            <span className="text-xs font-medium text-ink-muted">
              {isEs ? "Tema e idioma" : "Theme & language"}
            </span>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
          </div>

          <div className="border-t border-border pt-3">
            {isAuthenticated && user ? (
              <div className="space-y-2">
                <p className="text-xs text-ink-muted font-medium px-3">
                  {user.fullName}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    clearAuth();
                    closeAll();
                    router.push("/login");
                  }}
                  className="w-full text-left min-h-[44px] px-3 rounded-md text-rose-400 hover:bg-surface font-medium text-sm flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.nav.signOut}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={closeAll}
                  className="w-full min-h-[44px] flex items-center justify-center rounded-md border border-border font-medium text-xs text-ink whitespace-nowrap hover:bg-surface transition-colors"
                >
                  {t.auth.signInBtn}
                </Link>
                <Link
                  href="/register"
                  onClick={closeAll}
                  className="w-full min-h-[44px] flex items-center justify-center rounded-md bg-primary hover:bg-primary-hover font-medium text-xs text-primary-ink whitespace-nowrap transition-colors"
                >
                  {t.auth.signUpBtn}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
