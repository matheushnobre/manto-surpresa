"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  RefreshCw,
  Search,
} from "lucide-react";
import OrderCard from "@/components/orders/OrderCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AdminOrder,
  ORDER_STATUS_OPTIONS,
  updateAdminOrderStatus,
} from "@/services/adminService";

interface OrdersManagerProps {
  orders: AdminOrder[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onStatusUpdated: (orderId: number, newStatus: string) => void;
}

export default function OrdersManager({
  orders,
  loading,
  error,
  onRefresh,
  onStatusUpdated,
}: OrdersManagerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [draftStatuses, setDraftStatuses] = useState<Record<number, string>>({});
  const [savingOrderId, setSavingOrderId] = useState<number | null>(null);
  const [rowSuccessId, setRowSuccessId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<{ orderId: number; message: string } | null>(null);

  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "Todos" ||
        order.status.toLowerCase() === statusFilter.toLowerCase();

      if (!matchesStatus) return false;
      if (!query) return true;

      const idMatch = String(order.id).includes(query);
      const nameMatch = order.client?.name?.toLowerCase().includes(query) ?? false;
      const emailMatch = order.client?.email?.toLowerCase().includes(query) ?? false;
      return idMatch || nameMatch || emailMatch;
    });
  }, [orders, searchTerm, statusFilter]);

  async function handleSaveStatus(order: AdminOrder) {
    const nextStatus = draftStatuses[order.id] ?? order.status;
    if (!nextStatus || nextStatus === order.status) return;

    setSavingOrderId(order.id);
    setRowError(null);
    setRowSuccessId(null);

    try {
      const updated = await updateAdminOrderStatus(order.id, nextStatus);
      onStatusUpdated(order.id, updated.status);
      setDraftStatuses((prev) => {
        const copy = { ...prev };
        delete copy[order.id];
        return copy;
      });
      setRowSuccessId(order.id);
      setTimeout(() => {
        setRowSuccessId((current) => (current === order.id ? null : current));
      }, 3000);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao atualizar status do pedido.";
      setRowError({ orderId: order.id, message });
    } finally {
      setSavingOrderId(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border-2 border-primary bg-white p-4 shadow-[5px_5px_0px_#0E2357] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="text"
            placeholder="Buscar por nº do pedido, nome ou e-mail do cliente..."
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
            onClick={onRefresh}
            disabled={loading}
            className="h-10 px-4 text-sm font-semibold"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {loading && orders.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-gray-600">Carregando pedidos da loja...</p>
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
            Ajuste os filtros ou aguarde novos pedidos na loja.
          </p>
        </div>
      )}

      <div className="space-y-5">
        {filteredOrders.map((order) => {
          const selectedStatus = draftStatuses[order.id] ?? order.status;
          const isSaving = savingOrderId === order.id;
          const hasChanged = selectedStatus !== order.status;

          return (
            <OrderCard
              key={order.id}
              order={order}
              footer={
                <div className="mt-5 flex flex-col gap-3 border-t border-gray-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      htmlFor={`order-status-${order.id}`}
                      className="text-sm font-semibold text-primary"
                    >
                      Alterar status:
                    </label>
                    <select
                      id={`order-status-${order.id}`}
                      value={selectedStatus}
                      disabled={isSaving}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftStatuses((prev) => ({ ...prev, [order.id]: val }));
                        setRowError(null);
                      }}
                      className="h-10 rounded-lg border-2 border-primary/50 bg-white px-3 text-sm font-medium text-primary outline-none focus:border-primary"
                    >
                      {ORDER_STATUS_OPTIONS.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>

                    <Button
                      type="button"
                      disabled={!hasChanged || isSaving}
                      onClick={() => handleSaveStatus(order)}
                      className="h-10 bg-[#5CFF5C] px-4 font-bold text-primary"
                    >
                      {isSaving ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Salvando...
                        </span>
                      ) : (
                        "Salvar status"
                      )}
                    </Button>
                  </div>

                  {rowSuccessId === order.id && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Status atualizado com sucesso!
                    </span>
                  )}

                  {rowError?.orderId === order.id && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600">
                      <AlertCircle className="h-4 w-4" />
                      {rowError.message}
                    </span>
                  )}
                </div>
              }
            />
          );
        })}
      </div>
    </section>
  );
}
