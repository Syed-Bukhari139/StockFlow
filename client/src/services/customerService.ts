import api from "../api/axios";

// Customer data returned by the backend
export interface Customer {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  created_at: string;
  updated_at?: string;
}

// Data required when creating or updating a customer
export interface CustomerFormData {
  name: string;
  email: string;
  phone: string;
  address: string;
}

// Fetch all customers belonging to the logged-in company
export const getCustomers = async (): Promise<Customer[]> => {
  const response = await api.get("/customers");
  return response.data.customers;
};

// Create a new customer
export const createCustomer = async (
  customerData: CustomerFormData,
): Promise<Customer> => {
  const response = await api.post("/customers", customerData);
  return response.data.customer;
};

// Update an existing customer
export const updateCustomer = async (
  id: number,
  customerData: CustomerFormData,
): Promise<Customer> => {
  const response = await api.put(`/customers/${id}`, customerData);
  return response.data.customer;
};

// Delete a customer
export const deleteCustomer = async (id: number): Promise<void> => {
  await api.delete(`/customers/${id}`);
};



