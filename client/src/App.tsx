import {
  LayoutDashboard,
  Package,
  Boxes,
  Users,
  ShoppingCart,
  ClipboardList,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Bell,
  Search,
  ArrowUpRight,
  MoreHorizontal,
} from "lucide-react";

// Temporary dashboard statistics.
// Later, these values will come from the dashboard API.
const stats = [
  {
    title: "Total Products",
    value: "248",
    change: "+12 this month",
    trend: "up",
    icon: Package,
    iconStyle: "bg-blue-100 text-blue-600",
  },
  {
    title: "Total Orders",
    value: "1,284",
    change: "+8.2% this month",
    trend: "up",
    icon: ShoppingCart,
    iconStyle: "bg-purple-100 text-purple-600",
  },
  {
    title: "Total Customers",
    value: "356",
    change: "+5.4% this month",
    trend: "up",
    icon: Users,
    iconStyle: "bg-emerald-100 text-emerald-600",
  },
  {
    title: "Low Stock Items",
    value: "12",
    change: "Needs attention",
    trend: "down",
    icon: AlertTriangle,
    iconStyle: "bg-amber-100 text-amber-600",
  },
];

// Sidebar navigation items and their icons.
const navigation = [
  { title: "Dashboard", icon: LayoutDashboard },
  { title: "Products", icon: Package },
  { title: "Stock Management", icon: Boxes },
  { title: "Customers", icon: Users },
  { title: "Orders", icon: ShoppingCart },
  { title: "Audit Logs", icon: ClipboardList },
];

// Temporary recent orders for the dashboard table.
const recentOrders = [
  {
    id: "ORD-1024",
    customer: "John Smith",
    date: "28 Nov 2026",
    amount: "£245.00",
    status: "Completed",
  },
  {
    id: "ORD-1023",
    customer: "Sarah Johnson",
    date: "28 Nov 2026",
    amount: "£189.50",
    status: "Processing",
  },
  {
    id: "ORD-1022",
    customer: "Michael Brown",
    date: "27 Nov 2026",
    amount: "£420.00",
    status: "Pending",
  },
  {
    id: "ORD-1021",
    customer: "Emily Wilson",
    date: "27 Nov 2026",
    amount: "£95.00",
    status: "Completed",
  },
  {
    id: "ORD-1020",
    customer: "David Taylor",
    date: "26 Nov 2026",
    amount: "£310.00",
    status: "Cancelled",
  },
];

// Temporary low-stock products.
// These will later be loaded from the stock API.
const lowStockProducts = [
  { name: "Wireless Mouse", sku: "WM-001", stock: 3, threshold: 10 },
  { name: "Mechanical Keyboard", sku: "MK-002", stock: 5, threshold: 15 },
  { name: "USB-C Hub", sku: "UH-003", stock: 2, threshold: 8 },
  { name: "Laptop Stand", sku: "LS-004", stock: 4, threshold: 10 },
];

// Reusable status badge with a different style for each order status.
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Completed: "bg-emerald-100 text-emerald-700",
    Processing: "bg-blue-100 text-blue-700",
    Pending: "bg-amber-100 text-amber-700",
    Cancelled: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function App() {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">

      {/* Sidebar containing the StockFlow logo and navigation links. */}
      <aside className="w-full shrink-0 bg-slate-900 p-6 text-white md:min-h-screen md:w-64">
        <h1 className="mb-10 text-2xl font-bold tracking-tight">
          Stock<span className="text-blue-400">Flow</span>
        </h1>

        <p className="mb-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Main Menu
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = item.title === "Dashboard";

            return (
              <a
                key={item.title}
                href="#"
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                <span>{item.title}</span>
              </a>
            );
          })}
        </nav>

        {/* Sidebar footer. */}
        <div className="mt-12 rounded-xl bg-slate-800 p-4">
          <p className="text-sm font-semibold text-white">
            StockFlow Pro
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Manage your inventory and orders in one place.
          </p>
        </div>
      </aside>

      {/* Main dashboard content. */}
      <main className="min-w-0 flex-1 p-5 md:p-8">

        {/* Top header with page title, search and user information. */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Dashboard
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Welcome back! Here's what's happening with your business.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 sm:flex">
              <Search size={17} className="text-slate-400" />
              <input
                type="text"
                placeholder="Search..."
                className="w-32 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </div>

            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-lg border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:bg-slate-50"
            >
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
            </button>

            <div className="flex items-center gap-3 rounded-lg bg-white p-2 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                A
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-800">
                  Admin User
                </p>
                <p className="text-xs text-slate-500">Administrator</p>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard statistics cards. */}
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            const TrendIcon =
              stat.trend === "up" ? TrendingUp : TrendingDown;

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
                  {stat.value}
                </p>

                <div className="flex items-center gap-1.5">
                  <TrendIcon
                    size={15}
                    className={
                      stat.trend === "up"
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }
                  />
                  <p className="text-xs font-medium text-slate-500">
                    {stat.change}
                  </p>
                </div>
              </div>
            );
          })}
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
              className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View all
              <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Order ID</th>
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 text-sm font-semibold text-blue-600">
                      {order.id}
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-slate-800">
                      {order.customer}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">
                      {order.date}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {order.amount}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        aria-label={`More options for ${order.id}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <MoreHorizontal size={19} />
                      </button>
                    </td>
                  </tr>
                ))}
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
                  <th className="px-5 py-4 font-semibold">Available Stock</th>
                  <th className="px-5 py-4 font-semibold">Threshold</th>
                  <th className="px-5 py-4 font-semibold">Stock Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {lowStockProducts.map((product) => (
                  <tr
                    key={product.sku}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {product.name}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">
                      {product.sku}
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-red-600">
                      {product.stock} units
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">
                      {product.threshold} units
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                        Low Stock
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Footer information. */}
        <footer className="mt-8 pb-4 text-center text-xs text-slate-400">
          StockFlow Inventory Management Platform
        </footer>
      </main>
    </div>
  );
}

export default App;
