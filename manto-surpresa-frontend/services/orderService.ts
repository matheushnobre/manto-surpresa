import { useAuthStore } from "@/stores/authStore";
import type { OrderDetails, OrderItemDetails } from "@/types/order";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type OrderItem = OrderItemDetails;
export type MyOrder = OrderDetails;

export async function getMyOrders(token?: string): Promise<MyOrder[]> {
  const authToken = token ?? useAuthStore.getState().token;

  if (!authToken) {
    throw new Error("Usuário não autenticado. Realize o login novamente.");
  }

  const response = await fetch(`${API_URL}/order/my-orders`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      useAuthStore.getState().logout();
      throw new Error("Sessão expirada. Por favor, autentique-se novamente.");
    }

    const error = await response.json().catch(() => null);
    throw new Error(error?.detail || "Falha ao consultar produtos do cliente.");
  }

  return response.json();
}

