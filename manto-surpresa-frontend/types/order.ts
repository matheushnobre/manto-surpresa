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

export interface OrderItemDetails {
  box_id: number;
  box_name: string;
  quantity: number;
  size: string;
  unit_price: number;
}

export interface OrderClientInfo {
  id: number;
  name: string;
  email: string;
  telephone: string;
}

export interface OrderAddressInfo {
  cep: string;
  road: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
}

export interface OrderDetails {
  id: number;
  order_id: number;
  date: string;
  status: string;
  subtotal: number;
  client?: OrderClientInfo | null;
  address?: OrderAddressInfo | null;
  items: OrderItemDetails[];
}
