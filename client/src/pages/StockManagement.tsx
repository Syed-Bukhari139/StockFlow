import { useEffect, useState } from "react";
import axios from "axios";
import {
  Boxes,
  Package,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  History,
  Search,
  X,
  Plus,
  Minus,
  ClipboardList,
} from "lucide-react";

import {
  getStockProducts,
  getLowStockProducts,
  getStockMovements,
  addStock,
  removeStock,
  adjustStock,
} from "../services/stockService";

import type {
  StockProduct,
  StockMovement,
} from "../services/stockService";

type StockAction = "stock_in" | "stock_out" | "adjustment";

interface StockManagementProps {
  userRole: string;
}

const formatDate = (value: string) => {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMovement = (type: string) => {
  const labels: Record<string, string> = {
    stock_in: "Stock In",
    stock_out: "Stock Out",
    adjustment: "Adjustment",
    order: "Order",
    cancellation: "Cancellation",
  };

  return labels[type] || type;
};

export default function StockManagement({
  userRole,
}: StockManagementProps) {
  const [products, setProducts] = useState<StockProduct[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<StockProduct[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [action, setAction] = useState<StockAction>("stock_in");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const canAdjust = userRole === "admin" || userRole === "manager";

  // Load products, low-stock alerts and movement history
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const [productData, lowStockData, movementData] =
          await Promise.all([
            getStockProducts(),
            getLowStockProducts(),
            getStockMovements(),
          ]);

        if (!cancelled) {
          setProducts(productData);
          setLowStockProducts(lowStockData);
          setMovements(movementData);
          setError("");
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message = axios.isAxiosError(err)
            ? err.response?.data?.message
            : null;

          setError(message || "Unable to load stock information.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Refresh all stock information after an update
  const refreshData = async () => {
    const [productData, lowStockData, movementData] =
      await Promise.all([
        getStockProducts(),
        getLowStockProducts(),
        getStockMovements(),
      ]);

    setProducts(productData);
    setLowStockProducts(lowStockData);
    setMovements(movementData);
  };

  // Open the stock action modal
  const openModal = (selectedAction: StockAction, productId = "") => {
    setAction(selectedAction);
    setSelectedProduct(productId);
    setQuantity("");
    setReason("");
    setFormError("");
    setSuccessMessage("");
    setModalOpen(true);
  };

  // Submit stock action to the backend
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const productId = Number(selectedProduct);
    const amount = Number(quantity);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      setFormError("Please select a product.");
      return;
    }

    if (!Number.isSafeInteger(amount) || amount < 0) {
      setFormError("Please enter a valid whole number.");
      return;
    }

    if (action !== "adjustment" && amount <= 0) {
      setFormError("Quantity must be greater than zero.");
      return;
    }

    if (action === "adjustment" && !canAdjust) {
      setFormError("You do not have permission to adjust stock.");
      return;
    }

    setSubmitting(true);
    setFormError("");

    try {
      const data = {
        productId,
        quantity: amount,
        reason: reason.trim(),
      };

      if (action === "stock_in") {
        await addStock(data);
      } else if (action === "stock_out") {
        await removeStock(data);
      } else {
        await adjustStock({
          productId,
          newQuantity: amount,
          reason: reason.trim(),
        });
      }

      await refreshData();

      setModalOpen(false);
      setSuccessMessage(
        action === "stock_in"
          ? "Stock added successfully."
          : action === "stock_out"
            ? "Stock removed successfully."
            : "Stock adjusted successfully.",
      );
    } catch (err: unknown) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : null;

      setFormError(message || "Stock operation failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMovements = movements.filter((movement) => {
    const searchValue = search.toLowerCase();

    return (
      movement.product_name.toLowerCase().includes(searchValue) ||
      movement.sku.toLowerCase().includes(searchValue) ||
      formatMovement(movement.movement_type)
        .toLowerCase()
        .includes(searchValue)
    );
  });

  const totalUnits = products.reduce(
    (total, product) => total + Number(product.quantity),
    0,
  );

  const outOfStock = products.filter(
    (product) => Number(product.quantity) === 0,
  ).length;

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <RefreshCw size={20} className="animate-spin" />
          Loading stock information...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Stock Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Monitor inventory, manage stock levels and track movements.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshData()}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Success and error messages */}
      {successMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button
            type="button"
            onClick={() => void refreshData()}
            className="ml-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Inventory summary cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Products
            </p>
            <Package className="text-blue-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {products.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Products in your inventory
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Stock Units
            </p>
            <Boxes className="text-indigo-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {totalUnits.toLocaleString("en-GB")}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Units currently available
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Low Stock Alerts
            </p>
            <AlertTriangle className="text-amber-500" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-amber-600">
            {lowStockProducts.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Products at or below threshold
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Out of Stock
            </p>
            <Package className="text-red-500" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-red-600">
            {outOfStock}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Products with zero quantity
          </p>
        </div>
      </div>

      {/* Stock action buttons */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h3 className="font-semibold text-slate-900">
            Stock Operations
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Choose an operation to update your inventory.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <button
            type="button"
            onClick={() => openModal("stock_in")}
            className="flex items-center gap-4 rounded-xl border border-green-200 bg-green-50 p-5 text-left transition hover:border-green-400 hover:bg-green-100"
          >
            <div className="rounded-lg bg-green-100 p-3 text-green-700">
              <ArrowDownToLine size={24} />
            </div>
            <div>
              <p className="font-semibold text-green-900">Stock In</p>
              <p className="mt-1 text-xs text-green-700">
                Receive new inventory
              </p>
            </div>
            <Plus className="ml-auto text-green-700" size={20} />
          </button>

          <button
            type="button"
            onClick={() => openModal("stock_out")}
            className="flex items-center gap-4 rounded-xl border border-orange-200 bg-orange-50 p-5 text-left transition hover:border-orange-400 hover:bg-orange-100"
          >
            <div className="rounded-lg bg-orange-100 p-3 text-orange-700">
              <ArrowUpFromLine size={24} />
            </div>
            <div>
              <p className="font-semibold text-orange-900">Stock Out</p>
              <p className="mt-1 text-xs text-orange-700">
                Remove inventory
              </p>
            </div>
            <Minus className="ml-auto text-orange-700" size={20} />
          </button>

          {canAdjust && (
            <button
              type="button"
              onClick={() => openModal("adjustment")}
              className="flex items-center gap-4 rounded-xl border border-blue-200 bg-blue-50 p-5 text-left transition hover:border-blue-400 hover:bg-blue-100"
            >
              <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
                <RefreshCw size={24} />
              </div>
              <div>
                <p className="font-semibold text-blue-900">
                  Stock Adjustment
                </p>
                <p className="mt-1 text-xs text-blue-700">
                  Set actual stock quantity
                </p>
              </div>
              <ClipboardList className="ml-auto text-blue-700" size={20} />
            </button>
          )}
        </div>
      </section>

      {/* Low stock alerts */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h3 className="font-semibold text-slate-900">
              Low Stock Alerts
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Products that need replenishment
            </p>
          </div>
          <AlertTriangle className="text-amber-500" size={22} />
        </div>

        {lowStockProducts.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            <Package className="mx-auto mb-3 text-slate-300" size={30} />
            All products are above their low-stock thresholds.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Product</th>
                  <th className="px-6 py-4 font-semibold">SKU</th>
                  <th className="px-6 py-4 font-semibold">Available</th>
                  <th className="px-6 py-4 font-semibold">Threshold</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {product.name}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {product.sku}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {product.quantity}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {product.low_stock_threshold}
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                        {Number(product.quantity) === 0
                          ? "Out of Stock"
                          : "Low Stock"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openModal("stock_in", String(product.id))}
                        className="font-medium text-blue-600 hover:text-blue-800"
                      >
                        Add Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Stock movement history */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <History size={20} className="text-blue-600" />
              <h3 className="font-semibold text-slate-900">
                Stock Movement History
              </h3>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Recent inventory transactions
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search movements..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {filteredMovements.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No stock movements found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Product</th>
                  <th className="px-6 py-4 font-semibold">Type</th>
                  <th className="px-6 py-4 font-semibold">Quantity Change</th>
                  <th className="px-6 py-4 font-semibold">Reason</th>
                  <th className="px-6 py-4 font-semibold">User</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMovements.map((movement) => (
                  <tr key={movement.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">
                        {movement.product_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {movement.sku}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {formatMovement(movement.movement_type)}
                      </span>
                    </td>
                    <td
                      className={`px-6 py-4 font-semibold ${
                        movement.quantity_change > 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {movement.quantity_change > 0 ? "+" : ""}
                      {movement.quantity_change}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {movement.reason || "—"}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {movement.user_name || "System"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                      {formatDate(movement.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Stock operation modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {action === "stock_in"
                    ? "Add Stock"
                    : action === "stock_out"
                      ? "Remove Stock"
                      : "Adjust Stock"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {action === "adjustment"
                    ? "Enter the actual physical quantity."
                    : "Enter the quantity for this stock operation."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label
                  htmlFor="stock-product"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Select Product
                </label>
                <select
                  id="stock-product"
                  value={selectedProduct}
                  onChange={(event) => setSelectedProduct(event.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Choose a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.sku}) — Current: {product.quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="stock-quantity"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  {action === "adjustment"
                    ? "New Physical Quantity"
                    : "Quantity"}
                </label>
                <input
                  id="stock-quantity"
                  type="number"
                  min={action === "adjustment" ? 0 : 1}
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                  placeholder={
                    action === "adjustment"
                      ? "Enter actual stock quantity"
                      : "Enter quantity"
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="stock-reason"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Reason <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  id="stock-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={3}
                  placeholder="Add a note about this stock operation..."
                  className="w-full resize-none rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Processing..."
                    : action === "stock_in"
                      ? "Add Stock"
                      : action === "stock_out"
                        ? "Remove Stock"
                        : "Save Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

