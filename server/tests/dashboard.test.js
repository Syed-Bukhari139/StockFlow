const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("../config/db", () => ({
  query: jest.fn(),
  end: jest.fn().mockResolvedValue(undefined),
}));

const pool = require("../config/db");
const app = require("../server");

describe("Dashboard API", () => {
  let token;

  beforeEach(() => {
    jest.clearAllMocks();

    token = jwt.sign(
      {
        id: 1,
        companyId: 1,
        role: "admin",
      },
      process.env.JWT_SECRET
    );
  });

  describe("Authentication", () => {
    test("should reject requests without a token", async () => {
      const endpoints = [
        "/api/dashboard/summary",
        "/api/dashboard/recent-orders",
        "/api/dashboard/recent-stock-movements",
        "/api/dashboard/monthly-sales",
        "/api/dashboard/low-stock-products",
      ];

      for (const endpoint of endpoints) {
        const response = await request(app).get(endpoint);

        expect(response.status).toBe(401);
      }

      expect(pool.query).not.toHaveBeenCalled();
    });
  });

  describe("GET /api/dashboard/summary", () => {
    test("should return dashboard summary", async () => {
      pool.query.mockResolvedValue({
        rows: [
          {
            total_products: "20",
            total_customers: "15",
            total_orders: "30",
            pending_orders: "5",
            low_stock_products: "3",
            inventory_value: "12500.50",
            completed_sales: "8500.75",
          },
        ],
      });

      const response = await request(app)
        .get("/api/dashboard/summary")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        summary: {
          totalProducts: 20,
          totalCustomers: 15,
          totalOrders: 30,
          pendingOrders: 5,
          lowStockProducts: 3,
          inventoryValue: 12500.5,
          completedSales: 8500.75,
        },
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("total_products"),
        [1]
      );
    });

    test("should return 500 when database query fails", async () => {
      pool.query.mockRejectedValue(new Error("Database error"));

      const response = await request(app)
        .get("/api/dashboard/summary")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: "error",
        message: "Failed to retrieve dashboard summary",
      });
    });
  });

  describe("GET /api/dashboard/recent-orders", () => {
    test("should return recent orders", async () => {
      const orders = [
        {
          id: 1,
          order_number: "ORD-001",
          status: "pending",
          total_amount: "250.00",
          customer_name: "Ali",
        },
        {
          id: 2,
          order_number: "ORD-002",
          status: "completed",
          total_amount: "500.00",
          customer_name: "Ahmed",
        },
      ];

      pool.query.mockResolvedValue({ rows: orders });

      const response = await request(app)
        .get("/api/dashboard/recent-orders")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        count: 2,
        orders,
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("LIMIT 5"),
        [1]
      );
    });

    test("should return empty orders list", async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const response = await request(app)
        .get("/api/dashboard/recent-orders")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        count: 0,
        orders: [],
      });
    });

    test("should return 500 when database query fails", async () => {
      pool.query.mockRejectedValue(new Error("Database error"));

      const response = await request(app)
        .get("/api/dashboard/recent-orders")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: "error",
        message: "Failed to retrieve recent orders",
      });
    });
  });

  describe("GET /api/dashboard/recent-stock-movements", () => {
    test("should return recent stock movements", async () => {
      const movements = [
        {
          id: 1,
          movement_type: "stock_in",
          quantity_change: 10,
          reason: "New stock",
          product_name: "Laptop",
          sku: "LAP-001",
        },
        {
          id: 2,
          movement_type: "stock_out",
          quantity_change: -2,
          reason: "Order fulfilled",
          product_name: "Mouse",
          sku: "MOU-001",
        },
      ];

      pool.query.mockResolvedValue({ rows: movements });

      const response = await request(app)
        .get("/api/dashboard/recent-stock-movements")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        count: 2,
        movements,
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("LIMIT 10"),
        [1]
      );
    });

    test("should return empty movements list", async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const response = await request(app)
        .get("/api/dashboard/recent-stock-movements")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        count: 0,
        movements: [],
      });
    });

    test("should return 500 when database query fails", async () => {
      pool.query.mockRejectedValue(new Error("Database error"));

      const response = await request(app)
        .get("/api/dashboard/recent-stock-movements")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: "error",
        message: "Failed to retrieve recent stock movements",
      });
    });
  });

  describe("GET /api/dashboard/monthly-sales", () => {
    test("should return monthly sales with numeric values", async () => {
      const monthlySales = [
        {
          month: "Jun 2026",
          total_sales: "1500.50",
          total_orders: "5",
        },
        {
          month: "Jul 2026",
          total_sales: "2500",
          total_orders: "8",
        },
      ];

      pool.query.mockResolvedValue({ rows: monthlySales });

      const response = await request(app)
        .get("/api/dashboard/monthly-sales")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        monthlySales: [
          {
            month: "Jun 2026",
            totalSales: 1500.5,
            totalOrders: 5,
          },
          {
            month: "Jul 2026",
            totalSales: 2500,
            totalOrders: 8,
          },
        ],
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("generate_series"),
        [1]
      );
    });

    test("should return empty monthly sales list", async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const response = await request(app)
        .get("/api/dashboard/monthly-sales")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        monthlySales: [],
      });
    });

    test("should return 500 when database query fails", async () => {
      pool.query.mockRejectedValue(new Error("Database error"));

      const response = await request(app)
        .get("/api/dashboard/monthly-sales")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: "error",
        message: "Failed to retrieve monthly sales",
      });
    });
  });

  describe("GET /api/dashboard/low-stock-products", () => {
    test("should return low-stock products", async () => {
      const products = [
        {
          id: 1,
          name: "Laptop",
          sku: "LAP-001",
          quantity: 2,
          low_stock_threshold: 5,
          category_name: "Electronics",
        },
        {
          id: 2,
          name: "Mouse",
          sku: "MOU-001",
          quantity: 3,
          low_stock_threshold: 10,
          category_name: "Accessories",
        },
      ];

      pool.query.mockResolvedValue({ rows: products });

      const response = await request(app)
        .get("/api/dashboard/low-stock-products")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        count: 2,
        products,
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("low_stock_threshold"),
        [1]
      );
    });

    test("should return empty low-stock products list", async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const response = await request(app)
        .get("/api/dashboard/low-stock-products")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        count: 0,
        products: [],
      });
    });

    test("should return 500 when database query fails", async () => {
      pool.query.mockRejectedValue(new Error("Database error"));

      const response = await request(app)
        .get("/api/dashboard/low-stock-products")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: "error",
        message: "Failed to retrieve low-stock products",
      });
    });
  });
});
