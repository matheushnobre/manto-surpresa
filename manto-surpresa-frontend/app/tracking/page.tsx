"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Loader2,
  LogOut,
  Package,
  RefreshCw,
  Search,
} from "lucide-react";
import OrderCard from "@/components/orders/OrderCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getMyOrders, MyOrder } from "@/services/orderService";
import { useAuthStore } from "@/stores/authStore";
import { ORDER_STATUS_OPTIONS } from "@/types/order";

function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;

  const stateToken = useAuthStore.getState().token;
  if (stateToken) return stateToken;

  const cookieMatch = document.cookie.match(/(^| )auth_token=([^;]+)/);
  if (cookieMatch) return decodeURIComponent(cookieMatch[2]);

  try {
    const raw = localStorage.getItem("auth-storage");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.state?.token) return parsed.state.token;
    }
  } catch {
    // Ignora erro de parsing
  }

  return null;
}

export default function Tracking() {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const email = useAuthStore((state) => state.email);
  const logout = useAuthStore((state) => state.logout);

  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");

  const fetchOrders = useCallback(
    async (tokenToUse?: string, showSpinner = true) => {
      const activeToken = tokenToUse || token || getStoredToken();
      if (!activeToken) {
        router.replace("/code_verification?redirect=/tracking");
        return;
      }

      if (showSpinner) {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await getMyOrders(activeToken);
        setOrders(data);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
          if (
            err.message.includes("autenticado") ||
            err.message.includes("expirada")
          ) {
            logout();
            router.replace("/code_verification?redirect=/tracking");
          }
        } else {
          setError("Não foi possível carregar seus pedidos.");
        }
      } finally {
        setLoading(false);
      }
    },
    [token, logout, router]
  );

  useEffect(() => {
    let active = true;
    const activeToken = token || getStoredToken();

    if (!activeToken) {
      router.replace("/code_verification?redirect=/tracking");
      return;
    }

    if (!token && activeToken) {
      useAuthStore.setState({ token: activeToken });
    }

    async function loadInitial() {
      try {
        const data = await getMyOrders(activeToken as string);
        if (!active) return;
        setOrders(data);
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof Error) {
          setError(err.message);
          if (
            err.message.includes("autenticado") ||
            err.message.includes("expirada")
          ) {
            logout();
            router.replace("/code_verification?redirect=/tracking");
          }
        } else {
          setError("Não foi possível carregar seus pedidos.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitial();

    return () => {
      active = false;
    };
  }, [token, logout, router]);

  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "Todos" ||
        order.status.toLowerCase() === statusFilter.toLowerCase();

      if (!matchesStatus) return false;
      if (!query) return true;

      const idMatch = String(order.order_id || order.id).includes(query);
      const itemMatch = order.items?.some((item) =>
        item.box_name?.toLowerCase().includes(query)
      );
      return idMatch || itemMatch;
    });
  }, [orders, searchTerm, statusFilter]);

  const handleLogout = () => {
    logout();
    router.replace("/code_verification");
  };

  if (loading && orders.length === 0 && !error) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-12 text-center">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-gray-600">Carregando seus pedidos...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col justify-between gap-4 border-b-2 border-primary/15 pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-primary bg-secondary text-primary shadow-[3px_3px_0px_#0E2357]">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-primary sm:text-3xl">
              Meus Pedidos
            </h1>
            <p className="text-sm text-gray-600">
              Logado como:{" "}
              <span className="font-semibold text-primary">
                {email || orders[0]?.client?.email || "Cliente"}
              </span>
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={handleLogout}
          className="flex items-center gap-2 border-2 border-red-300 text-red-600 hover:bg-red-50 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sair da conta
        </Button>
      </div>

      <section className="space-y-6 mt-8">
        <div className="flex flex-col gap-4 rounded-xl border-2 border-primary bg-white p-4 shadow-[5px_5px_0px_#0E2357] sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              type="text"
              placeholder="Buscar por nº do pedido ou nome da box..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-10 pl-9 border-primary/30"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filtrar pedidos por status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-lg border border-primary/40 bg-white px-3 text-sm font-medium text-primary outline-none focus:border-primary"
            >
              <option value="Todos">Todos os status</option>
              {ORDER_STATUS_OPTIONS.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>

            <Button
              type="button"
              onClick={() => fetchOrders()}
              disabled={loading}
              className="h-10 px-4 text-sm font-semibold"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
          </div>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-gray-600">Carregando seus pedidos...</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {!loading && !error && filteredOrders.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-primary/30 bg-white py-14 text-center">
            <Package className="mx-auto mb-3 h-10 w-10 text-gray-400" />
            <h3 className="text-lg font-semibold text-primary">
              Nenhum pedido encontrado
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {orders.length === 0
                ? "Ainda não identificamos compras registradas com este e-mail."
                : "Ajuste os filtros para localizar seus pedidos."}
            </p>
          </div>
        )}

        {!loading && filteredOrders.length > 0 && (
          <div className="space-y-5">
            {filteredOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
