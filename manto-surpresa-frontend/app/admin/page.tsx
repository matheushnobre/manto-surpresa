"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Loader2,
  LogOut,
  PackagePlus,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBoxes } from "@/services/boxService";
import {
  AdminOrder,
  getAdminOrders,
  verifyAdminAccess,
} from "@/services/adminService";
import { getStoredAdminToken, useAdminAuthStore } from "@/stores/adminAuthStore";
import { Box } from "@/types/box";
import OrdersManager from "./OrdersManager";
import ProductForm from "./ProductForm";

export default function AdminDashboardPage() {
  const router = useRouter();
  const token = useAdminAuthStore((state) => state.token);
  const email = useAdminAuthStore((state) => state.email);
  const logout = useAdminAuthStore((state) => state.logout);

  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(email);
  const [verifying, setVerifying] = useState(true);
  const [activeTab, setActiveTab] = useState<"orders" | "products">("orders");

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [boxes, setBoxes] = useState<Box[]>([]);
  const [loadingBoxes, setLoadingBoxes] = useState(false);

  const loadOrders = useCallback(async (authToken?: string) => {
    try {
      setLoadingOrders(true);
      setOrdersError(null);
      const data = await getAdminOrders(authToken);
      setOrders(data);
    } catch (err) {
      if (err instanceof Error) {
        setOrdersError(err.message);
      } else {
        setOrdersError("Não foi possível carregar os pedidos.");
      }
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const loadBoxes = useCallback(async () => {
    try {
      setLoadingBoxes(true);
      const data = await getBoxes();
      setBoxes(data);
    } catch {
      // Mantém lista atual caso falhe temporariamente
    } finally {
      setLoadingBoxes(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function validateAndLoad() {
      const activeToken = token || getStoredAdminToken();

      if (!activeToken) {
        router.replace("/admin/login");
        return;
      }

      if (!token && activeToken) {
        useAdminAuthStore.setState({ token: activeToken });
      }

      try {
        const verification = await verifyAdminAccess(activeToken);
        if (!verification.authorized || !verification.can_enter) {
          throw new Error("Administrador não está apto a entrar no sistema.");
        }

        if (!active) return;
        setVerifiedEmail(verification.email);
        useAdminAuthStore.setState({ email: verification.email });
        setVerifying(false);

        await Promise.all([loadOrders(activeToken), loadBoxes()]);
      } catch {
        logout();
        if (active) {
          router.replace("/admin/login");
        }
      }
    }

    validateAndLoad();

    return () => {
      active = false;
    };
  }, [token, logout, router, loadOrders, loadBoxes]);

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const pendingOrders = orders.filter(
      (order) => order.status.toLowerCase() === "pendente"
    ).length;
    const paidOrInProgressOrders = orders.filter((order) =>
      ["pago", "em preparação", "enviado", "entregue"].includes(
        order.status.toLowerCase()
      )
    ).length;

    return {
      totalOrders,
      pendingOrders,
      paidOrInProgressOrders,
      totalBoxes: boxes.length,
    };
  }, [orders, boxes]);

  function handleStatusUpdated(orderId: number, newStatus: string) {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
  }

  function handleLogout() {
    logout();
    router.replace("/admin/login");
  }

  if (verifying) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-12 text-center">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-gray-600">
          Validando permissões de administrador...
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col justify-between gap-4 border-b-2 border-primary/15 pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-primary bg-secondary text-primary shadow-[3px_3px_0px_#0E2357]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-primary sm:text-3xl">
              Painel Administrativo
            </h1>
            <p className="text-sm text-gray-600">
              Logado como:{" "}
              <span className="font-semibold text-primary">
                {verifiedEmail || email || "Administrador"}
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

      <div className="my-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border-4 border-primary bg-white p-4 shadow-[5px_5px_0px_#0E2357]">
          <p className="text-xs font-bold uppercase text-gray-500">Total de pedidos</p>
          <p className="mt-1 text-3xl font-black text-primary">{stats.totalOrders}</p>
        </div>

        <div className="rounded-xl border-4 border-primary bg-secondary p-4 shadow-[5px_5px_0px_#0E2357]">
          <p className="text-xs font-bold uppercase text-primary/70">Pendentes</p>
          <p className="mt-1 text-3xl font-black text-primary">{stats.pendingOrders}</p>
        </div>

        <div className="rounded-xl border-4 border-primary bg-white p-4 shadow-[5px_5px_0px_#0E2357]">
          <p className="text-xs font-bold uppercase text-gray-500">Pagos / Em andamento</p>
          <p className="mt-1 text-3xl font-black text-primary">
            {stats.paidOrInProgressOrders}
          </p>
        </div>

        <div className="rounded-xl border-4 border-primary bg-secondary p-4 shadow-[5px_5px_0px_#0E2357]">
          <p className="text-xs font-bold uppercase text-primary/70">Produtos ativos</p>
          <p className="mt-1 text-3xl font-black text-primary">{stats.totalBoxes}</p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        <Button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`h-11 px-5 text-sm font-bold ${
            activeTab === "orders"
              ? "bg-primary text-white hover:translate-x-0 hover:translate-y-0"
              : "bg-white text-primary"
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Gerenciar Pedidos
        </Button>

        <Button
          type="button"
          onClick={() => setActiveTab("products")}
          className={`h-11 px-5 text-sm font-bold ${
            activeTab === "products"
              ? "bg-primary text-white hover:translate-x-0 hover:translate-y-0"
              : "bg-white text-primary"
          }`}
        >
          <PackagePlus className="h-4 w-4" />
          Cadastrar Produto
        </Button>
      </div>

      {activeTab === "orders" ? (
        <OrdersManager
          orders={orders}
          loading={loadingOrders}
          error={ordersError}
          onRefresh={() => loadOrders()}
          onStatusUpdated={handleStatusUpdated}
        />
      ) : (
        <ProductForm
          boxes={boxes}
          loadingBoxes={loadingBoxes}
          onBoxCreated={() => loadBoxes()}
        />
      )}
    </main>
  );
}
