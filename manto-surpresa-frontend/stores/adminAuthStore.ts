import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AdminAuthStore {
  token: string | null;
  email: string | null;
  setAdminAuth: (token: string, email: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

const ADMIN_COOKIE_NAME = "admin_auth_token";

export function setAdminAuthCookie(token: string) {
  if (typeof document !== "undefined") {
    document.cookie = `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Lax`;
  }
}

export function removeAdminAuthCookie() {
  if (typeof document !== "undefined") {
    document.cookie = `${ADMIN_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function getStoredAdminToken(): string | null {
  if (typeof window === "undefined") return null;

  const stateToken = useAdminAuthStore.getState().token;
  if (stateToken) return stateToken;

  const cookieMatch = document.cookie.match(/(^| )admin_auth_token=([^;]+)/);
  if (cookieMatch) return decodeURIComponent(cookieMatch[2]);

  try {
    const raw = localStorage.getItem("admin-auth-storage");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.state?.token) return parsed.state.token;
    }
  } catch {
    // Ignora erro de parsing
  }

  return null;
}

export const useAdminAuthStore = create<AdminAuthStore>()(
  persist(
    (set, get) => ({
      token: null,
      email: null,

      setAdminAuth: (token: string, email: string) => {
        setAdminAuthCookie(token);
        set({ token, email });
      },

      logout: () => {
        removeAdminAuthCookie();
        set({ token: null, email: null });
      },

      isAuthenticated: () => {
        return Boolean(get().token);
      },
    }),
    {
      name: "admin-auth-storage",
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          setAdminAuthCookie(state.token);
        }
      },
    }
  )
);
