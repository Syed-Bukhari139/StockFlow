import { useEffect, useState } from "react";
import axios from "axios";

import {
  LayoutDashboard,
  Package,
  Boxes,
  Users,
  ShoppingCart,
  ClipboardList,
  TrendingUp,
  AlertTriangle,
  Search,
  ArrowUpRight,
  Activity,
  Wallet,
  RefreshCw,
  LogOut,
} from "lucide-react";

import Login from "./pages/Login";
import Products from "./pages/Products";
import StockManagement from "./pages/StockManagement";
import Customers from "./pages/Customers";
import Orders from "./pages/Orders";
import AuditLogs from "./pages/AuditLogs";

import {
  getDashboardSummary,
  getRecentOrders,
  getRecentStockMovements,
  getMonthlySales,
  getLowStockProducts,
} from "./services/dashboardService";

import type {
  DashboardSummary,
  RecentOrder,
  RecentStockMovement,
  MonthlySale,
  LowStockProduct,
} from "./services/dashboardService";

// User information returned by the login API.
interface User {
  id: number;
  company_id: number;
  name: string;
  email: string;
  role: string;
}

// Safely retrieve the logged-in user from localStorage.
function getStoredUser(): User | null {
  try {
    const storedUser = localStorage.getItem("user");
    return storedUser ? (JSON.parse(storedUser) as User) : null;
  } catch {
    return null;
  }
}

// Sidebar navigation items.
const navigation = [
  { title: "Dashboard", icon: LayoutDashboard },
  { title: "Products", icon: Package },
  { title: "Stock Management", icon: Boxes },
  { title: "Customers", icon: Users },
  { title: "Orders", icon: ShoppingCart },
  { title: "Audit Logs", icon: ClipboardList },
];

// Format currency values as GBP.
function formatCurrency(value: number | string) {
  return Number(value || 0).toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
  });
}

// Format dates for dashboard tables.
function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Convert API order statuses into readable labels.
function formatStatus(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

// Reusable status badge for orders.
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completed: "bg-emerald-100 text-emerald-700",
    processing: "bg-blue-100 text-blue-700",
    pending: "bg-amber-100 text-amber-700",
    cancelled: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status.toLowerCase()] || "bg-slate-100 text-slate-600"
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function App() {
  // Check whether a JWT token already exists.
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => Boolean(localStorage.getItem("token")),
  );

  // Store the logged-in user's information.
  const [user, setUser] = useState<User | null>(getStoredUser);

  // Track which page is currently selected in the sidebar.
  const [activePage, setActivePage] = useState("Dashboard");

  // Store dashboard data received from the backend API.
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [recentStockMovements, setRecentStockMovements] = useState<
    RecentStockMovement[]
  >([]);
  const [monthlySales, setMonthlySales] = useState<MonthlySale[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<
    LowStockProduct[]
  >([]);

  // Track loading, API errors and dashboard search.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboardSearch, setDashboardSearch] = useState("");

  // Trigger a fresh dashboard request when retrying.
  const [reloadKey, setReloadKey] = useState(0);

  // Called after successful login.
  const handleLoginSuccess = () => {
    setUser(getStoredUser());
    setIsAuthenticated(true);
    setActivePage("Dashboard");
  };

  // Remove the session and return to the login page.
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setIsAuthenticated(false);
    setActivePage("Dashboard");

    setSummary(null);
    setRecentOrders([]);
    setRecentStockMovements([]);
    setMonthlySales([]);
    setLowStockProducts([]);
    setDashboardSearch("");
    setError(null);
    setLoading(false);
  };

  // Fetch dashboard data only when the user is authenticated.
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const controller = new AbortController();

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch all five dashboard endpoints simultaneously.
        const [
          summaryData,
          ordersData,
          movementsData,
          salesData,
          lowStockData,
        ] = await Promise.all([
          getDashboardSummary(controller.signal),
          getRecentOrders(controller.signal),
          getRecentStockMovements(controller.signal),
          getMonthlySales(controller.signal),
          getLowStockProducts(controller.signal),
        ]);

        // Save the API responses in React state.
        setSummary(summaryData);
        setRecentOrders(ordersData);
        setRecentStockMovements(movementsData);
        setMonthlySales(salesData);
        setLowStockProducts(lowStockData);
      } catch (err) {
        // Ignore requests cancelled during logout or cleanup.
        if (controller.signal.aborted || axios.isCancel(err)) {
          return;
        }

        console.error("Dashboard API error:", err);

        // An expired or invalid JWT requires a fresh login.
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          handleLogout();
          return;
        }

        setError("Unable to load dashboard data. Please try again.");
      } finally {
        // Do not update loading state after cancellation.
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchDashboardData();

    // Cancel pending requests when the effect is cleaned up.
    return () => {
      controller.abort();
    };
  }, [isAuthenticated, reloadKey]);

  // Show the login page when no session exists.
  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Dashboard statistics using real backend data.
  const stats = [
    {
      title: "Total Products",
      value: summary?.totalProducts ?? 0,
      description: "Products in your inventory",
      icon: Package,
      iconStyle: "bg-blue-100 text-blue-600",
    },
    {
      title: "Total Orders",
      value: summary?.totalOrders ?? 0,
      description: `${summary?.pendingOrders ?? 0} pending orders`,
      icon: ShoppingCart,
      iconStyle: "bg-purple-100 text-purple-600",
    },
    {
      title: "Total Customers",
      value: summary?.totalCustomers ?? 0,
      description: "Registered customers",
      icon: Users,
      iconStyle: "bg-emerald-100 text-emerald-600",
    },
    {
      title: "Low Stock Items",
      value: summary?.lowStockProducts ?? 0,
      description: "Products needing attention",
      icon: AlertTriangle,
      iconStyle: "bg-amber-100 text-amber-600",
    },
  ];

  // Find the highest monthly sales value for the chart.
  const highestMonthlySales = Math.max(
    ...monthlySales.map((sale) => Number(sale.totalSales)),
    0,
  );

  // Filter dashboard records using the search input.
  const searchTerm = dashboardSearch.trim().toLowerCase();

  const filteredOrders = recentOrders.filter((order) =>
    [
      order.order_number,
      order.customer_name || "",
      order.status,
    ].some((value) => value.toLowerCase().includes(searchTerm)),
  );

  const filteredLowStockProducts = lowStockProducts.filter((product) =>
    [
      product.name,
      product.sku,
      product.category_name || "",
    ].some((value) => value.toLowerCase().includes(searchTerm)),
  );

  const filteredStockMovements = recentStockMovements.filter((movement) =>
    [
      movement.product_name,
      movement.sku,
      movement.movement_type,
      movement.reason || "",
    ].some((value) => value.toLowerCase().includes(searchTerm)),
  );

  const displayName = user?.name || "User";
  const displayRole = user?.role
    ? formatStatus(user.role)
    : "User";
  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
      {/* Sidebar containing the StockFlow logo and navigation links. */}
      <aside className="w-full shrink-0 bg-slate-900 p-4 text-white md:min-h-screen md:w-64 md:p-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight md:mb-10">
          Stock<span className="text-blue-400">Flow</span>
        </h1>

        <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500 md:px-4">
          Main Menu
        </p>

        <nav
          aria-label="Main navigation"
          className="flex flex-wrap gap-2 md:block md:space-y-2"
        >
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = item.title === activePage;

            return (
              <button
                key={item.title}
                type="button"
                onClick={() => setActivePage(item.title)}
                aria-current={isActive ? "page" : undefined}
                className={`flex w-auto items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition md:w-full md:gap-3 md:px-4 md:py-3 ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.title}
              </button>
            );
          })}
        </nav>

        {/* Sidebar footer. */}
        <div className="mt-6 hidden rounded-xl bg-slate-800 p-4 md:block">
          <p className="text-sm font-semibold text-white">StockFlow Pro</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Manage your inventory and orders in one place.
          </p>
        </div>
      </aside>

      {/* Main application content. */}
      <main className="min-w-0 flex-1 p-4 md:p-8">
        {activePage === "Products" ? (
          <Products userRole={user?.role ?? "staff"} />
        ) : activePage === "Stock Management" ? (
          <StockManagement userRole={user?.role ?? "staff"} />
        ) : activePage === "Customers" ? (
          <Customers userRole={user?.role ?? "staff"} />
        ) : activePage === "Orders" ? (
          <Orders />
        ) : activePage === "Audit Logs" ? (
          <AuditLogs />
        ) : (
          <>
            {/* Dashboard header. */}
            <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Dashboard
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Welcome back! Here's what's happening with your business.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Dashboard search. */}
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <Search size={17} className="text-slate-400" />
                  <input
                    type="search"
                    value={dashboardSearch}
                    onChange={(event) =>
                      setDashboardSearch(event.target.value)
                    }
                    placeholder="Search dashboard..."
                    aria-label="Search dashboard records"
                    className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-400 sm:w-48"
                  />
                </div>

                {/* Logged-in user information and logout button. */}
                <div className="flex items-center gap-3 rounded-lg bg-white p-2 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                    {userInitial}
                  </div>

                  <div className="hidden sm:block">
                    <p className="text-sm font-semibold text-slate-800">
                      {displayName}
                    </p>
                    <p className="text-xs text-slate-500">{displayRole}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Log out"
                    title="Log out"
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <LogOut size={19} />
                  </button>
                </div>
              </div>
            </header>

            {/* Display API loading and error messages. */}
            {loading && (
              <div
                role="status"
                className="mb-6 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700"
              >
                <RefreshCw size={18} className="animate-spin" />
                Loading dashboard data...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <p>{error}</p>

                <button
                  type="button"
                  onClick={() => setReloadKey((previous) => previous + 1)}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw size={15} />
                  Try again
                </button>
              </div>
            )}

            {/* Dashboard statistics cards. */}
            <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.title}
                    className="rounded-xl border border-slate-200/70 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>

                      <div className={`rounded-lg p-3 ${stat.iconStyle}`}>
                        <Icon size={21} />
                      </div>
                    </div>

                    <p className="my-4 text-3xl font-bold tracking-tight text-slate-900">
                      {Number(stat.value).toLocaleString("en-GB")}
                    </p>

                    <p className="text-xs font-medium text-slate-500">
                      {stat.description}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* Additional financial summary cards. */}
            <section className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="flex items-center gap-4 rounded-xl border border-slate-200/70 bg-white p-5 shadow-sm">
                <div className="rounded-lg bg-indigo-100 p-3 text-indigo-600">
                  <Wallet size={23} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Inventory Value</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {formatCurrency(summary?.inventoryValue ?? 0)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-slate-200/70 bg-white p-5 shadow-sm">
                <div className="rounded-lg bg-emerald-100 p-3 text-emerald-600">
                  <TrendingUp size={23} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Completed Sales</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {formatCurrency(summary?.completedSales ?? 0)}
                  </p>
                </div>
              </div>
            </section>

            {/* Recent orders table. */}
            <section className="mt-8 overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h3 className="font-bold text-slate-900">Recent Orders</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Latest orders placed by your customers
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePage("Orders")}
                  className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  View all
                  <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Order ID</th>
                      <th className="px-5 py-4 font-semibold">Customer</th>
                      <th className="px-5 py-4 font-semibold">Date</th>
                      <th className="px-5 py-4 font-semibold">Amount</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {!loading && filteredOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-8 text-center text-sm text-slate-500"
                        >
                          {searchTerm
                            ? "No matching orders found."
                            : "No orders found."}
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-5 py-4 text-sm font-semibold text-blue-600">
                            {order.order_number}
                          </td>
                          <td className="px-5 py-4 text-sm font-medium text-slate-800">
                            {order.customer_name || "Walk-in Customer"}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500">
                            {formatDate(order.created_at)}
                          </td>
                          <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                            {formatCurrency(order.total_amount)}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Low stock products table. */}
            <section className="mt-8 overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={19} className="text-amber-500" />
                    <h3 className="font-bold text-slate-900">
                      Low Stock Products
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Products that need stock replenishment
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePage("Stock Management")}
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Manage Stock
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[550px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Product</th>
                      <th className="px-5 py-4 font-semibold">SKU</th>
                      <th className="px-5 py-4 font-semibold">
                        Available Stock
                      </th>
                      <th className="px-5 py-4 font-semibold">Threshold</th>
                      <th className="px-5 py-4 font-semibold">Stock Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {!loading && filteredLowStockProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-8 text-center text-sm text-slate-500"
                        >
                          {searchTerm
                            ? "No matching low-stock products found."
                            : "No low-stock products found."}
                        </td>
                      </tr>
                    ) : (
                      filteredLowStockProducts.map((product) => (
                        <tr
                          key={product.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                            {product.name}
                            {product.category_name && (
                              <span className="mt-1 block text-xs font-normal text-slate-400">
                                {product.category_name}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500">
                            {product.sku}
                          </td>
                          <td className="px-5 py-4 text-sm font-bold text-red-600">
                            {product.quantity} units
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500">
                            {product.low_stock_threshold} units
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                              Low Stock
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Monthly sales section. */}
            <section className="mt-8 rounded-xl border border-slate-200/70 bg-white p-5 shadow-sm">
              <div className="mb-6">
                <h3 className="font-bold text-slate-900">Monthly Sales</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Completed sales over the last six months
                </p>
              </div>

              {monthlySales.length === 0 && !loading ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No monthly sales data available.
                </p>
              ) : (
                <div className="space-y-5">
                  {monthlySales.map((sale, index) => {
                    const salesValue = Number(sale.totalSales);
                    const percentage =
                      highestMonthlySales > 0
                        ? (salesValue / highestMonthlySales) * 100
                        : 0;

                    return (
                      <div key={`${sale.month}-${index}`}>
                        <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium text-slate-600">
                            {sale.month}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {formatCurrency(salesValue)}
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>

                        <p className="mt-1 text-xs text-slate-400">
                          {sale.totalOrders} orders
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Recent stock movements section. */}
            <section className="mt-8 overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-5">
                <div className="flex items-center gap-2">
                  <Activity size={19} className="text-blue-600" />
                  <h3 className="font-bold text-slate-900">
                    Recent Stock Movements
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Latest inventory changes
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {!loading && filteredStockMovements.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-slate-500">
                    {searchTerm
                      ? "No matching stock movements found."
                      : "No stock movements found."}
                  </p>
                ) : (
                  filteredStockMovements.map((movement) => (
                    <div
                      key={movement.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {movement.product_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {movement.sku} ·{" "}
                          {movement.movement_type.replaceAll("_", " ")}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {movement.reason || "No reason provided"} ·{" "}
                          {formatDate(movement.created_at)}
                        </p>
                      </div>

                      <span
                        className={`text-sm font-bold ${
                          movement.quantity_change > 0
                            ? "text-emerald-600"
                            : "text-red-600"
                        }`}
                      >
                        {movement.quantity_change > 0 ? "+" : ""}
                        {movement.quantity_change} units
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Footer information. */}
            <footer className="mt-8 pb-4 text-center text-xs text-slate-400">
              StockFlow Inventory Management Platform
            </footer>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
