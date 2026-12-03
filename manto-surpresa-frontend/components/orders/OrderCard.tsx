"use client";

import type { ReactNode } from "react";
import { MapPin, Package, User } from "lucide-react";
import type { OrderDetails } from "@/types/order";

interface OrderCardProps {
  order: OrderDetails;
  footer?: ReactNode;
}

export function getOrderStatusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case "pago":
    case "entregue":
      return "bg-green-100 text-green-800 border-green-300";
    case "em preparação":
    case "enviado":
      return "bg-secondary text-primary border-primary/30";
    case "pendente":
      return "bg-amber-100 text-amber-800 border-amber-300";
    case "cancelado":
    case "expirado":
    case "recusado":
    case "reembolsado":
    case "estornado":
      return "bg-red-100 text-red-800 border-red-300";
    default:
      return "bg-gray-100 text-gray-800 border-gray-300";
  }
}

export function formatOrderDate(dateValue: string): string {
  if (!dateValue) return "-";
  const parsed = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleDateString("pt-BR");
}

export function formatOrderCurrency(value: number): string {
  return Number(value || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function OrderCard({ order, footer }: OrderCardProps) {
  return (
    <article className="rounded-xl border-4 border-primary bg-white p-5 shadow-[6px_6px_0px_#0E2357] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Pedido #{order.order_id || order.id}
          </span>
          <p className="text-sm text-gray-600">
            Data: {formatOrderDate(order.date)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase ${getOrderStatusBadgeClass(
              order.status
            )}`}
          >
            {order.status}
          </span>
          <span className="text-xl font-bold text-primary">
            R$ {formatOrderCurrency(order.subtotal)}
          </span>
        </div>
      </div>

      {(order.client || order.address) && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-primary/15 bg-[#CDEBFD]/35 p-3.5">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
              <User className="h-4 w-4" />
              <span>Cliente</span>
            </div>
            {order.client ? (
              <div className="space-y-0.5 text-sm text-gray-700">
                <p className="font-semibold text-gray-900">{order.client.name}</p>
                <p>{order.client.email}</p>
                <p>Tel: {order.client.telephone}</p>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Dados do cliente indisponíveis.</p>
            )}
          </div>

          <div className="rounded-lg border border-primary/15 bg-[#CDEBFD]/35 p-3.5">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
              <MapPin className="h-4 w-4" />
              <span>Endereço de entrega</span>
            </div>
            {order.address ? (
              <div className="space-y-0.5 text-sm text-gray-700">
                <p>
                  {order.address.road}, {order.address.number}
                  {order.address.complement ? ` - ${order.address.complement}` : ""}
                </p>
                <p>
                  {order.address.neighborhood} • {order.address.city}/{order.address.state}
                </p>
                <p>CEP: {order.address.cep}</p>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Endereço indisponível.</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-4">
        <h4 className="mb-2 text-sm font-bold text-primary">Itens do pedido</h4>
        <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 px-3">
          {order.items?.map((item, idx) => (
            <div
              key={`${order.id}-${item.box_id}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
            >
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                <span>
                  {item.box_name || `Caixa #${item.box_id}`} — Tamanho:{" "}
                  <strong>{item.size}</strong> (x{item.quantity})
                </span>
              </div>
              <span className="font-semibold text-primary">
                R$ {formatOrderCurrency(item.unit_price * item.quantity)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {footer}
    </article>
  );
}
