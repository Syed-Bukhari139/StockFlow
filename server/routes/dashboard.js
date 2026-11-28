const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

// Get dashboard summary
router.get("/summary", async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const result = await pool.query(
      `SELECT
        (SELECT COUNT(*)
         FROM products
         WHERE company_id = $1) AS total_products,

        (SELECT COUNT(*)
         FROM customers
         WHERE company_id = $1) AS total_customers,

        (SELECT COUNT(*)
         FROM orders
         WHERE company_id = $1) AS total_orders,

        (SELECT COUNT(*)
         FROM orders
         WHERE company_id = $1
         AND status = 'pending') AS pending_orders,

        (SELECT COUNT(*)
         FROM products
         WHERE company_id = $1
         AND quantity <= low_stock_threshold) AS low_stock_products,

        (SELECT COALESCE(SUM(price * quantity), 0)
         FROM products
         WHERE company_id = $1) AS inventory_value,

        (SELECT COALESCE(SUM(total_amount), 0)
         FROM orders
         WHERE company_id = $1
         AND status = 'completed') AS completed_sales`,
      [companyId]
    );

    const summary = result.rows[0];

    res.status(200).json({
      status: "success",
      summary: {
        totalProducts: Number(summary.total_products),
        totalCustomers: Number(summary.total_customers),
        totalOrders: Number(summary.total_orders),
        pendingOrders: Number(summary.pending_orders),
        lowStockProducts: Number(summary.low_stock_products),
        inventoryValue: Number(summary.inventory_value),
        completedSales: Number(summary.completed_sales),
      },
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve dashboard summary",
    });
  }
});

// Get recent orders
router.get("/recent-orders", async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const result = await pool.query(
      `SELECT
        o.id,
        o.order_number,
        o.status,
        o.total_amount,
        o.created_at,
        c.name AS customer_name
       FROM orders o
       LEFT JOIN customers c
         ON o.customer_id = c.id
         AND c.company_id = o.company_id
       WHERE o.company_id = $1
       ORDER BY o.created_at DESC
       LIMIT 5`,
      [companyId]
    );

    res.status(200).json({
      status: "success",
      count: result.rows.length,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Recent orders error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve recent orders",
    });
  }
});

// Get recent stock movements
router.get("/recent-stock-movements", async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const result = await pool.query(
      `SELECT
        sm.id,
        sm.movement_type,
        sm.quantity_change,
        sm.reason,
        sm.created_at,
        p.name AS product_name,
        p.sku
       FROM stock_movements sm
       LEFT JOIN products p
         ON sm.product_id = p.id
         AND p.company_id = sm.company_id
       WHERE sm.company_id = $1
       ORDER BY sm.created_at DESC
       LIMIT 10`,
      [companyId]
    );

    res.status(200).json({
      status: "success",
      count: result.rows.length,
      movements: result.rows,
    });
  } catch (error) {
    console.error("Recent stock movements error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve recent stock movements",
    });
  }
});

// Get monthly sales for the last 6 months
router.get("/monthly-sales", async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const result = await pool.query(
      `SELECT
        TO_CHAR(months.month_start, 'Mon YYYY') AS month,
        COALESCE(SUM(o.total_amount), 0) AS total_sales,
        COUNT(o.id) AS total_orders
       FROM generate_series(
         DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
         DATE_TRUNC('month', CURRENT_DATE),
         INTERVAL '1 month'
       ) AS months(month_start)
       LEFT JOIN orders o
         ON DATE_TRUNC('month', o.created_at) = months.month_start
         AND o.company_id = $1
         AND o.status = 'completed'
       GROUP BY months.month_start
       ORDER BY months.month_start`,
      [companyId]
    );

    res.status(200).json({
      status: "success",
      monthlySales: result.rows.map((row) => ({
        month: row.month,
        totalSales: Number(row.total_sales),
        totalOrders: Number(row.total_orders),
      })),
    });
  } catch (error) {
    console.error("Monthly sales error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve monthly sales",
    });
  }
});

// Get low-stock products
router.get("/low-stock-products", async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const result = await pool.query(
      `SELECT
        p.id,
        p.name,
        p.sku,
        p.quantity,
        p.low_stock_threshold,
        c.name AS category_name
       FROM products p
       LEFT JOIN categories c
         ON p.category_id = c.id
         AND c.company_id = p.company_id
       WHERE p.company_id = $1
         AND p.quantity <= p.low_stock_threshold
       ORDER BY p.quantity ASC
       LIMIT 10`,
      [companyId]
    );

    res.status(200).json({
      status: "success",
      count: result.rows.length,
      products: result.rows,
    });
  } catch (error) {
    console.error("Low-stock products error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve low-stock products",
    });
  }
});

module.exports = router;

