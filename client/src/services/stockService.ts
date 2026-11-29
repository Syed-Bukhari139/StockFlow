
import api from "../api/axios";

// Product information used by stock management
export interface StockProduct {
  id: number;
  name: string;
  sku: string;
  quantity: number;
  low_stock_threshold: number;
  price: number | string;
}

// Stock movement information returned by the API
export interface StockMovement {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  user_id: number | null;
  user_name: string | null;
  movement_type: "stock_in" | "stock_out" | "adjustment" | "order" | "cancellation";
  quantity_change: number;
  reason: string | null;
  created_at: string;
}

// Data required to add or remove stock
export interface StockFormData {
  productId: number;
  quantity: number;
  reason: string;
}

// Data required to adjust stock
export interface StockAdjustmentData {
  productId: number;
  newQuantity: number;
  reason: string;
}

// Fetch all products for stock management
export const getStockProducts = async (): Promise<StockProduct[]> => {
  const response = await api.get("/products");
  return response.data.products;
};

// Fetch low-stock products
export const getLowStockProducts = async (): Promise<StockProduct[]> => {
  const response = await api.get("/stock/low-stock");
  return response.data.products;
};

// Fetch stock movement history
export const getStockMovements = async (): Promise<StockMovement[]> => {
  const response = await api.get("/stock/movements");
  return response.data.movements;
};

// Add stock to a product
export const addStock = async (data: StockFormData) => {
  const response = await api.post("/stock/in", data);
  return response.data;
};

// Remove stock from a product
export const removeStock = async (data: StockFormData) => {
  const response = await api.post("/stock/out", data);
  return response.data;
};

// Adjust a product's physical stock quantity
export const adjustStock = async (data: StockAdjustmentData) => {
  const response = await api.post("/stock/adjustment", data);
  return response.data;
};

