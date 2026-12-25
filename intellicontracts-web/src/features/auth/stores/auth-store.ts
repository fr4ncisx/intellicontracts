import { create } from "zustand";
import type { AuthUser } from "../services/auth-api";

interface AuthState {
  readonly user: AuthUser | null;
  readonly token: string | null;
  readonly isAuthenticated: boolean;
  readonly isLoading: boolean;
  readonly setAuth: (
    tokenOrUser: string | AuthUser,
    maybeUser?: AuthUser,
  ) => void;
  readonly clearAuth: () => void;
  readonly initialize: () => Promise<void>;
}

const STORAGE_KEY_USER = "intellicontracts_auth_user";

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  setAuth: (tokenOrUser: string | AuthUser, maybeUser?: AuthUser) => {
    const user =
      typeof tokenOrUser === "string" ? (maybeUser ?? null) : tokenOrUser;
    if (typeof window !== "undefined" && user) {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
      document.cookie = "intellicontracts_session=1; path=/; SameSite=Lax";
    }
    set({
      token: null,
      user,
      isAuthenticated: Boolean(user),
      isLoading: false,
    });
  },

  clearAuth: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEY_USER);
      document.cookie = "intellicontracts_session=; path=/; max-age=0";
      fetch("/api/v1/auth/logout", { method: "POST" }).catch(() => {});
    }
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  initialize: async () => {
    if (typeof window === "undefined") {
      set({ isLoading: false });
      return;
    }

    try {
      const storedUser = localStorage.getItem(STORAGE_KEY_USER);
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser) as AuthUser;
        set({
          user: parsedUser,
          isAuthenticated: true,
          isLoading: false,
        });
      }

      const res = await fetch("/api/v1/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          readonly user?: AuthUser;
          readonly id?: string;
        };
        const activeUser = (data.user ?? data) as AuthUser;
        if (activeUser?.email) {
          localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(activeUser));
          set({
            user: activeUser,
            isAuthenticated: true,
            isLoading: false,
          });
          return;
        }
      }
    } catch (_err) {
      void _err;
    }

    localStorage.removeItem(STORAGE_KEY_USER);
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },
}));
