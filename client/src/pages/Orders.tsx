import { useEffect, useState } from "react";
import axios from "axios";
import {
  Search,
  ShoppingCart,
  Clock,
  CheckCircle,
  Loader2,
  AlertCircle,
  RefreshCw,
  Eye,
  Plus,
  X,
} from "lucide-react";

import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  cancelOrder,
  type Order,
  type OrderStatus,
  type OrderDetails,
  type OrderItem,
} from "../services/orderService";

import {
  getCustomers,
  type Customer,
} from "../services/customerService";

import {
  getProducts,
  type Product,
} from "../services/productService";


const statusStyles: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  processing: "bg-blue-50 text-blue-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
  OrderStatus | "all"
  >("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create Order form state
const [showCreateForm, setShowCreateForm] = useState(false);
const [customers, setCustomers] = useState<Customer[]>([]);
const [products, setProducts] = useState<Product[]>([]);
const [selectedCustomer, setSelectedCustomer] = useState("");
const [orderItems, setOrderItems] = useState<
  { productId: string; quantity: number }[]
>([{ productId: "", quantity: 1 }]);
const [creatingOrder, setCreatingOrder] = useState(false);
const [formError, setFormError] = useState("");

const [showDetailsModal, setShowDetailsModal] = useState(false);
const [selectedOrder, setSelectedOrder] = useState<OrderDetails | null>(null);
const [selectedOrderItems, setSelectedOrderItems] = useState<OrderItem[]>([]);
const [loadingDetails, setLoadingDetails] = useState(false);
const [detailsError, setDetailsError] = useState("");

const [updatingStatus, setUpdatingStatus] = useState(false);
const [cancellingOrder, setCancellingOrder] = useState(false);
  

  // Fetch orders from the backend
  const loadOrders = async () => {
    try {
      setError("");
      const data = await getOrders();
      setOrders(data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Failed to load orders.",
        );
      } else {
        setError("An unexpected error occurred while loading orders.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch and display order details
const openOrderDetails = async (orderId: number) => {
  try {
    setLoadingDetails(true);
    setDetailsError("");
    setSelectedOrder(null);
    setSelectedOrderItems([]);
    setShowDetailsModal(true);

    const { order, items } = await getOrderById(orderId);

    setSelectedOrder(order);
    setSelectedOrderItems(items);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      setDetailsError(
        err.response?.data?.message || "Failed to load order details.",
      );
    } else {
      setDetailsError("An unexpected error occurred.");
    }
  } finally {
    setLoadingDetails(false);
  }
};

// Update order status
const handleUpdateStatus = async (
  orderId: number,
  status: "processing" | "completed",
) => {
  try {
    setUpdatingStatus(true);
    setDetailsError("");

    await updateOrderStatus(orderId, status);

    await loadOrders();
    await openOrderDetails(orderId);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      setDetailsError(
        err.response?.data?.message || "Failed to update order status.",
      );
    } else {
      setDetailsError("An unexpected error occurred.");
    }
  } finally {
    setUpdatingStatus(false);
  }
};

// Cancel an order
const handleCancelOrder = async (orderId: number) => {
  if (!window.confirm("Are you sure you want to cancel this order?")) {
    return;
  }

  try {
    setCancellingOrder(true);
    setDetailsError("");

    await cancelOrder(orderId);

    await loadOrders();
    await openOrderDetails(orderId);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      setDetailsError(
        err.response?.data?.message || "Failed to cancel order.",
      );
    } else {
      setDetailsError("An unexpected error occurred.");
    }
  } finally {
    setCancellingOrder(false);
  }
};


  // Load customers and products for the create order form
const openCreateForm = async () => {
  try {
    setFormError("");

    const [customerData, productData] = await Promise.all([
      getCustomers(),
      getProducts(),
    ]);

    setCustomers(customerData);
    setProducts(productData);

     
    setShowCreateForm(true);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      setFormError(
        err.response?.data?.message ||
          "Failed to load customers and products.",
      );
    } else {
      setFormError("An unexpected error occurred.");
    }
  }
};

// Add another product to the order
const addOrderItem = () => {
  setOrderItems((current) => [
    ...current,
    { productId: "", quantity: 1 },
  ]);
};

// Remove a product from the order
const removeOrderItem = (index: number) => {
  setOrderItems((current) =>
    current.length > 1
      ? current.filter((_, itemIndex) => itemIndex !== index)
      : current,
  );
};

// Update selected product
const updateOrderProduct = (index: number, productId: string) => {
  setOrderItems((current) =>
    current.map((item, itemIndex) =>
      itemIndex === index ? { ...item, productId } : item,
    ),
  );
};

// Update product quantity
const updateOrderQuantity = (index: number, quantity: number) => {
  setOrderItems((current) =>
    current.map((item, itemIndex) =>
      itemIndex === index ? { ...item, quantity } : item,
    ),
  );
};

// Submit a new customer order
const handleCreateOrder = async () => {
  setFormError("");

  if (!selectedCustomer) {
    setFormError("Please select a customer.");
    return;
  }

  if (orderItems.some((item) => !item.productId)) {
    setFormError("Please select a product for every order item.");
    return;
  }

  if (
  orderItems.some(
    (item) => !Number.isInteger(item.quantity) || item.quantity < 1,
  )
) {
    setFormError("Product quantities must be at least 1.");
    return;
  }

  const productIds = orderItems.map((item) => item.productId);

  if (new Set(productIds).size !== productIds.length) {
    setFormError("Please remove duplicate products from the order.");
    return;
  }

  for (const item of orderItems) {
    const product = products.find(
      (product) => Number(product.id) === Number(item.productId),
    );

    if (!product) {
      setFormError("One or more selected products are unavailable.");
      return;
    }

    if (item.quantity > product.quantity) {
      setFormError(
        `Only ${product.quantity} units of ${product.name} are available.`,
      );
      return;
    }
  }

  try {
    setCreatingOrder(true);

    await createOrder({
      customerId: Number(selectedCustomer),
      items: orderItems.map((item) => ({
        productId: Number(item.productId),
        quantity: item.quantity,
      })),
    });

    setShowCreateForm(false);
    setSelectedCustomer("");
    setOrderItems([{ productId: "", quantity: 1 }]);

    await loadOrders();
  } catch (err) {
    if (axios.isAxiosError(err)) {
      setFormError(
        err.response?.data?.message || "Failed to create order.",
      );
    } else {
      setFormError("An unexpected error occurred while creating the order.");
    }
  } finally {
    setCreatingOrder(false);
  }
};

  // Load orders when the page opens
  useEffect(() => {
    let isMounted = true;

    getOrders()
      .then((data) => {
        if (isMounted) {
          setOrders(data);
        }
      })
      .catch((err) => {
        if (!isMounted) return;

        if (axios.isAxiosError(err)) {
          setError(
            err.response?.data?.message || "Failed to load orders.",
          );
        } else {
          setError("An unexpected error occurred while loading orders.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter orders by search term, status and date range
  const filteredOrders = orders.filter((order) => {
    const searchTerm = search.toLowerCase();

    const matchesSearch =
      order.order_number.toLowerCase().includes(searchTerm) ||
      order.customer_name?.toLowerCase().includes(searchTerm) ||
      order.status.toLowerCase().includes(searchTerm);

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    const orderDate = order.created_at.slice(0, 10);

    const matchesStartDate =
      !startDate || orderDate >= startDate;

    const matchesEndDate =
      !endDate || orderDate <= endDate;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  // Calculate order statistics
  const pendingOrders = orders.filter(
    (order) => order.status === "pending",
  ).length;

  const processingOrders = orders.filter(
    (order) => order.status === "processing",
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "completed",
  ).length;

  // Format currency
  const formatCurrency = (amount: string | number) =>
    new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(Number(amount));

  // Format order date
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    // Calculate the order total
const orderTotal = orderItems.reduce((total, item) => {
  const product = products.find(
    (product) => Number(product.id) === Number(item.productId),
  );

  
  return total + (product ? Number(product.price) * item.quantity : 0);
}, 0);

// Format the order total
const formattedOrderTotal = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
}).format(orderTotal);

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            Order Management
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Orders
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage customer orders and track their progress.
          </p>
        </div>
        <button
          onClick={() => void openCreateForm()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={17} />
          Create Order
        </button>
        <button
          onClick={() => void loadOrders()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh Orders
        </button>
      </div>

      {/* Create Order Modal */}
{showCreateForm && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Create New Order
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select a customer and add products to this order.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm(false)}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      {formError && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {formError}
        </div>
      )}

      {/* Customer selection */}
      <div className="mb-6">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Customer
        </label>

        <select
          value={selectedCustomer}
          onChange={(event) => setSelectedCustomer(event.target.value)}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          <option value="">Select a customer</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
      </div>

      {/* Product selection */}
      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700">
            Order Items
          </h3>

          <button
            type="button"
            onClick={addOrderItem}
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <Plus size={16} />
            Add Product
          </button>
        </div>

        <div className="space-y-3">
          {orderItems.map((item, index) => (
            <div
              key={index}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Product
                </label>

                <select
                  value={item.productId}
                  onChange={(event) =>
                    updateOrderProduct(index, event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="">Select a product</option>

                  {products.map((product) => (
                    <option
    key={product.id}
    value={product.id}
    disabled={
      product.quantity < 1 ||
      orderItems.some(
        (orderItem, itemIndex) =>
          itemIndex !== index &&
          orderItem.productId === String(product.id),
      )
    }
  >
                      {product.name} ({product.sku}) — Stock: {product.quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-28">
                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Quantity
                </label>

                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(event) =>
                    updateOrderQuantity(index, Number(event.target.value))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="button"
                onClick={() => removeOrderItem(index)}
                disabled={orderItems.length === 1}
                className="self-end rounded-lg p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30 sm:self-center"
                title="Remove product"
              >
                <X size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Order total */}
<div className="mb-6 flex items-center justify-between rounded-xl bg-indigo-50 p-4">
  <div>
    <p className="text-sm font-medium text-indigo-700">
      Order Total
    </p>
    <p className="mt-1 text-xs text-indigo-500">
      Based on selected products and quantities
    </p>
  </div>

  <p className="text-2xl font-bold text-indigo-700">
    {formattedOrderTotal}
  </p>
</div>

      {/* Form actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => setShowCreateForm(false)}
          disabled={creatingOrder}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={() => void handleCreateOrder()}
          disabled={creatingOrder}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {creatingOrder ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <ShoppingCart size={17} />
              Create Order
            </>
          )}
        </button>
      </div>
    </div>
  </div>
)}

{/* Order Details Modal */}
{showDetailsModal && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Order Details
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            View order information and purchased products.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDetailsModal(false)}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      {loadingDetails && (
        <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
          <Loader2 size={20} className="animate-spin" />
          Loading order details...
        </div>
      )}

      {detailsError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {detailsError}
        </div>
      )}

      {!loadingDetails && selectedOrder && (
        <div className="space-y-6">
          {/* Order Information */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Order Number</p>
              <p className="mt-1 font-semibold text-slate-900">
                {selectedOrder.order_number}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Status</p>
              <span
                className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[selectedOrder.status]}`}
              >
                {selectedOrder.status}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Customer</p>
              <p className="mt-1 font-semibold text-slate-900">
                {selectedOrder.customer_name || "N/A"}
              </p>
              {selectedOrder.customer_email && (
                <p className="mt-1 text-xs text-slate-500">
                  {selectedOrder.customer_email}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Order Date</p>
              <p className="mt-1 font-semibold text-slate-900">
                {formatDate(selectedOrder.created_at)}
              </p>
            </div>
          </div>

          {/* Purchased Products */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              Purchased Products
            </h3>

            {selectedOrderItems.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                No products found for this order.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Quantity</th>
                      <th className="px-4 py-3">Unit Price</th>
                      <th className="px-4 py-3">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedOrderItems.map((item, index) => (
                      <tr key={item.id ?? `${item.product_id ?? "item"}-${index}`}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {item.product_name || "N/A"}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {item.sku || "N/A"}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatCurrency(item.unit_price ?? "0")}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {formatCurrency(item.subtotal ?? "0")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Order Notes and Total */}
          {selectedOrder.notes && (
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Order Notes</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {selectedOrder.notes}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl bg-indigo-50 p-4">
            <p className="text-sm font-semibold text-indigo-700">Order Total</p>
            <p className="text-xl font-bold text-indigo-700">
              {formatCurrency(selectedOrder.total_amount)}
            </p>
          </div>

          {(selectedOrder.status === "pending" ||
            selectedOrder.status === "processing") && (
            <div className="border-t border-slate-100 pt-5">
              <p className="mb-3 text-sm font-semibold text-slate-700">
                Order Actions
              </p>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                {selectedOrder.status === "pending" && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleUpdateStatus(selectedOrder.id, "processing")
                    }
                    disabled={updatingStatus || cancellingOrder}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {updatingStatus ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Mark as Processing"
                    )}
                  </button>
                )}

                {selectedOrder.status === "processing" && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleUpdateStatus(selectedOrder.id, "completed")
                    }
                    disabled={updatingStatus || cancellingOrder}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {updatingStatus ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Mark as Completed"
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleCancelOrder(selectedOrder.id)}
                  disabled={updatingStatus || cancellingOrder}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cancellingOrder ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Cancelling...
                    </>
                  ) : (
                    "Cancel Order"
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  </div>
)}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Orders</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {orders.length}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <ShoppingCart size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Pending Orders</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {pendingOrders}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Clock size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Processing Orders</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {processingOrders}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Loader2 size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Completed Orders</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {completedOrders}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <CheckCircle size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Orders list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
  <div>
    <h2 className="text-lg font-semibold text-slate-900">
      All Orders
    </h2>
    <p className="mt-1 text-sm text-slate-500">
      View and track customer orders.
    </p>
  </div>

  <div className="flex flex-col gap-3 sm:flex-row">
    <div className="relative w-full sm:max-w-xs">
      <Search
        size={18}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        type="text"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search orders..."
        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </div>

    <select
      value={statusFilter}
      onChange={(event) =>
        setStatusFilter(event.target.value as OrderStatus | "all")
      }
      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:max-w-[190px]"
    >
      <option value="all">All Statuses</option>
      <option value="pending">Pending</option>
      <option value="processing">Processing</option>
      <option value="completed">Completed</option>
      <option value="cancelled">Cancelled</option>
    </select>
    <input
      type="date"
      value={startDate}
      onChange={(event) => setStartDate(event.target.value)}
      aria-label="Start date"
      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:max-w-[180px]"
    />

    <input
      type="date"
      value={endDate}
      onChange={(event) => setEndDate(event.target.value)}
      aria-label="End date"
      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:max-w-[180px]"
    />
  </div>
</div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            {search || statusFilter !== "all" || startDate || endDate ? (
              <Search size={36} className="mx-auto text-slate-300" />
            ) : (
              <ShoppingCart size={36} className="mx-auto text-slate-300" />
            )}

            <h3 className="mt-4 font-semibold text-slate-900">
              {search || statusFilter !== "all" || startDate || endDate
               ? "No orders found"
               : "No orders yet"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {search
                ? "Try changing your search term."
                : "Create your first customer order to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Order</th>
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Items</th>
                  <th className="px-6 py-4 font-semibold">Total</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">
                        {order.order_number}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Order #{order.id}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-700">
                      {order.customer_name || "Customer unavailable"}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {order.item_count}{" "}
                      {order.item_count === 1 ? "item" : "items"}
                    </td>

                    <td className="px-6 py-4 text-sm font-semibold text-slate-900">
                      {formatCurrency(order.total_amount)}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatDate(order.created_at)}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[order.status]}`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex justify-end">
                        <button
                          title="View order details"
                          onClick={() => void openOrderDetails(order.id)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Eye size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}



