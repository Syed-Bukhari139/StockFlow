import api from "../api/axios";

// Product information returned by the backend
export interface Product {
  id: number;
  company_id: number;
  category_id: number | null;
  name: string;
  sku: string;
  description: string | null;
  price: number | string;
  quantity: number;
  low_stock_threshold: number;
  category_name: string | null;
  created_at: string;
  updated_at: string;
}

// Category information returned by the backend
export interface Category {
  id: number;
  name: string;
}

// Data required to create or update a product
export interface ProductFormData {
  name: string;
  sku: string;
  description: string;
  price: number;
  lowStockThreshold: number;
  categoryId: number | null;
}

// Fetch all products belonging to the company
export const getProducts = async (): Promise<Product[]> => {
  const response = await api.get("/products");
  return response.data.products;
};

// Fetch available product categories
export const getCategories = async (): Promise<Category[]> => {
  const response = await api.get("/categories");
  return response.data.categories;
};

// Create a new product
export const createProduct = async (
  product: ProductFormData,
): Promise<Product> => {
  const response = await api.post("/products", product);
  return response.data.product;
};

// Update an existing product
export const updateProduct = async (
  id: number,
  product: ProductFormData,
): Promise<Product> => {
  const response = await api.put(`/products/${id}`, product);
  return response.data.product;
};

// Delete a product
export const deleteProduct = async (id: number): Promise<void> => {
  await api.delete(`/products/${id}`);
};

