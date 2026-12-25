"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "../i18n/i18n-context";

function resolveTitle(
  pathname: string,
  t: ReturnType<typeof useI18n>["t"],
): string {
  if (!pathname || pathname === "/") return t.titles.home;
  if (pathname.startsWith("/how-it-works")) return t.titles.howItWorks;
  if (pathname.startsWith("/login")) return t.titles.login;
  if (pathname.startsWith("/register")) return t.titles.register;
  if (pathname.startsWith("/forgot-password")) return t.titles.forgotPassword;
  if (pathname.startsWith("/reset-password")) return t.titles.resetPassword;
  if (pathname.startsWith("/onboarding")) return t.titles.onboarding;
  if (pathname === "/contracts/new") return t.titles.newContract;
  if (pathname.startsWith("/contracts/")) return t.titles.contractDetail;
  if (pathname.startsWith("/contracts")) return t.titles.contracts;
  if (pathname.startsWith("/sign")) return t.titles.sign;
  if (pathname.startsWith("/verify")) return t.titles.verify;
  if (pathname.startsWith("/settings/keys")) return t.titles.keys;
  if (pathname.startsWith("/settings/security")) return t.titles.security;
  if (pathname.startsWith("/terms")) return t.titles.terms;
  if (pathname.startsWith("/privacy")) return t.titles.privacy;
  if (pathname.startsWith("/gdpr")) return t.titles.gdpr;
  if (pathname.startsWith("/unauthorized")) return t.titles.unauthorized;
  if (pathname.startsWith("/forbidden")) return t.titles.forbidden;
  if (pathname.startsWith("/rate-limited")) return t.titles.rateLimited;
  return t.titles.home;
}

export function DocumentTitleSync() {
  const pathname = usePathname();
  const { t, locale } = useI18n();

  const titleString = `IntelliContracts -- ${resolveTitle(pathname, t)}`;

  useEffect(() => {
    if (typeof document === "undefined") return;

    const enforceTitle = () => {
      if (document.title !== titleString) {
        document.title = titleString;
      }
    };

    enforceTitle();

    const rafId = requestAnimationFrame(enforceTitle);
    const timeoutId = setTimeout(enforceTitle, 50);

    const target = document.head;
    if (!target) {
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(timeoutId);
      };
    }

    const observer = new MutationObserver(() => {
      enforceTitle();
    });

    observer.observe(target, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    window.addEventListener("focus", enforceTitle);
    window.addEventListener("visibilitychange", enforceTitle);
    window.addEventListener("popstate", enforceTitle);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      observer.disconnect();
      window.removeEventListener("focus", enforceTitle);
      window.removeEventListener("visibilitychange", enforceTitle);
      window.removeEventListener("popstate", enforceTitle);
    };
  }, [titleString, locale, pathname]);

  return null;
}
