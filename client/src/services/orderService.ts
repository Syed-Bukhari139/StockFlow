import api from "../api/axios";

// Available order statuses
export type OrderStatus =
  | "pending"
  | "processing"
  | "completed"
  | "cancelled";

// Order summary returned by the backend
export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus;
  total_amount: string;
  notes: string | null;
  created_at: string;
  customer_name: string | null;
  item_count: number;
}

// Individual order item
export interface OrderItem {
  id?: number;
  product_id?: number;
  product_name?: string;
  sku?: string;
  productId?: number;
  quantity: number;
  unit_price?: string;
  subtotal?: string;
}

// Detailed order information
export interface OrderDetails extends Order {
  customer_id: number | null;
  customer_email?: string | null;
  created_by?: string | null;
  updated_at?: string;
}

// Data required to create an order
export interface CreateOrderData {
  customerId: number;
  items: {
    productId: number;
    quantity: number;
  }[];
  notes?: string;
}

// Fetch all company orders
export const getOrders = async (): Promise<Order[]> => {
  const response = await api.get("/orders");
  return response.data.orders;
};

// Fetch one order with its items
export const getOrderById = async (
  id: number,
): Promise<{ order: OrderDetails; items: OrderItem[] }> => {
  const response = await api.get(`/orders/${id}`);

  return {
    order: response.data.order,
    items: response.data.items,
  };
};

// Create a new order
export const createOrder = async (
  orderData: CreateOrderData,
) => {
  const response = await api.post("/orders", orderData);
  return response.data;
};

// Update order status
export const updateOrderStatus = async (
  id: number,
  status: "processing" | "completed",
) => {
  const response = await api.patch(`/orders/${id}/status`, {
    status,
  });

  return response.data.order;
};

// Cancel an order
export const cancelOrder = async (id: number) => {
  const response = await api.patch(`/orders/${id}/cancel`);
  return response.data.order;
};

