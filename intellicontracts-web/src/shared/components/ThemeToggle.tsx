"use client";

import React, { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";

type ThemeMode = "dark" | "light";

interface DocumentWithViewTransition {
  startViewTransition?: (updateCallback: () => void) => {
    readonly finished?: Promise<void>;
  };
}

const THEME_STORAGE_KEY = "intellicontracts_theme";

function readInitialTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    return "dark";
  }
  return "dark";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const initial = readInitialTheme();
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
    setMounted(true);
  }, []);

  const applyTheme = (next: ThemeMode) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      return;
    }
  };

  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const rect = event.currentTarget.getBoundingClientRect();
    const isPointerClick = event.clientX !== 0 || event.clientY !== 0;
    const x = isPointerClick ? event.clientX : rect.left + rect.width / 2;
    const y = isPointerClick ? event.clientY : rect.top + rect.height / 2;

    root.style.setProperty("--x", `${x}px`);
    root.style.setProperty("--y", `${y}px`);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const doc = document as Document & DocumentWithViewTransition;

    if (typeof doc.startViewTransition !== "function" || prefersReducedMotion) {
      applyTheme(next);
      return;
    }

    doc.startViewTransition(() => {
      flushSync(() => {
        applyTheme(next);
      });
    });
  };

  const isLight = mounted && theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? "Activar modo oscuro" : "Activar modo claro"}
      aria-pressed={isLight}
      title={isLight ? "Modo oscuro / Dark mode" : "Modo claro / Light mode"}
      className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-border bg-surface hover:bg-surface-hover text-ink transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
    >
      {isLight ? (
        <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}
