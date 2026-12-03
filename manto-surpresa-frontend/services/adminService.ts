import { getStoredAdminToken, useAdminAuthStore } from "@/stores/adminAuthStore";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const ORDER_STATUS_OPTIONS = [
  "Pendente",
  "Pago",
  "Em preparação",
  "Enviado",
  "Entregue",
  "Cancelado",
  "Expirado",
  "Recusado",
  "Reembolsado",
  "Estornado",
] as const;

export interface AdminLoginResponse {
  authorized: boolean;
  can_enter: boolean;
  email: string;
  access_token: string;
  token_type: string;
  expires_in: number;
  message: string;
}

export interface AdminVerifyResponse {
  authorized: boolean;
  can_enter: boolean;
  email: string;
  message: string;
}

export interface AdminOrderItem {
  box_id: number;
  box_name: string;
  quantity: number;
  size: string;
  unit_price: number;
}

export interface AdminOrder {
  id: number;
  order_id: number;
  date: string;
  status: string;
  subtotal: number;
  client: {
    id: number;
    name: string;
    email: string;
    telephone: string;
  } | null;
  address: {
    cep: string;
    road: string;
    number: string;
    complement: string | null;
    neighborhood: string;
    city: string;
    state: string;
  } | null;
  items: AdminOrderItem[];
}

export interface UpdateOrderStatusResponse {
  id: number;
  order_id: number;
  status: string;
  message: string;
}

export interface CreateBoxPayload {
  name: string;
  description: string;
  image: string;
  price: number;
}

export interface CreateBoxResponse {
  id: number;
  name: string;
  image: string;
  description: string;
  price: number;
  message: string;
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data: unknown = await response.json();
    if (typeof data === "object" && data !== null) {
      if ("detail" in data && typeof data.detail === "string") {
        return data.detail;
      }
      if ("message" in data && typeof data.message === "string") {
        return data.message;
      }
    }
  } catch {
    // Resposta sem JSON válido
  }
  return fallback;
}

function resolveAdminToken(token?: string): string {
  const authToken = token ?? getStoredAdminToken();
  if (!authToken) {
    throw new Error("Administrador não autenticado. Faça login novamente.");
  }
  return authToken;
}

export async function adminLogin(
  email: string,
  password: string
): Promise<AdminLoginResponse> {
  const response = await fetch(`${API_URL}/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "Não foi possível autenticar o administrador."
    );
    throw new Error(message);
  }

  return response.json();
}

export async function verifyAdminAccess(
  token?: string
): Promise<AdminVerifyResponse> {
  const authToken = resolveAdminToken(token);

  const response = await fetch(`${API_URL}/admin/verify`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      useAdminAuthStore.getState().logout();
    }
    const message = await parseErrorMessage(
      response,
      "Administrador não está apto a entrar no sistema."
    );
    throw new Error(message);
  }

  return response.json();
}

export async function getAdminOrders(token?: string): Promise<AdminOrder[]> {
  const authToken = resolveAdminToken(token);

  const response = await fetch(`${API_URL}/admin/orders`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      useAdminAuthStore.getState().logout();
      throw new Error("Sessão expirada ou sem permissão. Faça login novamente.");
    }
    const message = await parseErrorMessage(
      response,
      "Não foi possível carregar os pedidos."
    );
    throw new Error(message);
  }

  return response.json();
}

export async function updateAdminOrderStatus(
  orderId: number,
  status: string,
  token?: string
): Promise<UpdateOrderStatusResponse> {
  const authToken = resolveAdminToken(token);

  const response = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      useAdminAuthStore.getState().logout();
      throw new Error("Sessão expirada ou sem permissão. Faça login novamente.");
    }
    const message = await parseErrorMessage(
      response,
      "Não foi possível atualizar o status do pedido."
    );
    throw new Error(message);
  }

  return response.json();
}

export async function createBoxProduct(
  payload: CreateBoxPayload
): Promise<CreateBoxResponse> {
  const formData = new FormData();
  formData.append("name", payload.name.trim());
  formData.append("description", payload.description.trim());
  formData.append("image", payload.image.trim());
  formData.append("price", String(payload.price));

  const response = await fetch(`${API_URL}/box/add`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      "Não foi possível cadastrar o produto."
    );
    throw new Error(message);
  }

  return response.json();
}
