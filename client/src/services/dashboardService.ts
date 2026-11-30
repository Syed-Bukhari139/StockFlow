import api from "../api/axios";

// Dashboard summary data
export interface DashboardSummary {
  totalProducts: number;
  totalCustomers: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockProducts: number;
  inventoryValue: number | string;
  completedSales: number | string;
}

// Recent order data
export interface RecentOrder {
  id: number;
  order_number: string;
  status: string;
  total_amount: number | string;
  created_at: string;
  customer_name: string | null;
}

// Recent stock movement data
export interface RecentStockMovement {
  id: number;
  movement_type: string;
  quantity_change: number;
  reason: string | null;
  created_at: string;
  product_name: string;
  sku: string;
}

// Monthly sales data
export interface MonthlySale {
  month: string;
  totalSales: number | string;
  totalOrders: number;
}

// Low-stock product data
export interface LowStockProduct {
  id: number;
  name: string;
  sku: string;
  quantity: number;
  low_stock_threshold: number;
  category_name: string | null;
}

// Fetch dashboard summary
export const getDashboardSummary = async (signal?: AbortSignal) => {
  const response = await api.get("/dashboard/summary", { signal });
  return response.data.summary as DashboardSummary;
};

// Fetch the five most recent orders
export const getRecentOrders = async (signal?: AbortSignal) => {
  const response = await api.get("/dashboard/recent-orders", { signal });
  return response.data.orders as RecentOrder[];
};

// Fetch the ten most recent stock movements
export const getRecentStockMovements = async (signal?: AbortSignal) => {
  const response = await api.get("/dashboard/recent-stock-movements", {
    signal,
  });
  return response.data.movements as RecentStockMovement[];
};

// Fetch monthly sales for the last six months
export const getMonthlySales = async (signal?: AbortSignal) => {
  const response = await api.get("/dashboard/monthly-sales", { signal });
  return response.data.monthlySales as MonthlySale[];
};

// Fetch products that are running low on stock
export const getLowStockProducts = async (signal?: AbortSignal) => {
  const response = await api.get("/dashboard/low-stock-products", { signal });
  return response.data.products as LowStockProduct[];
};
