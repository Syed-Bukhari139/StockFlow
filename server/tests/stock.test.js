jest.mock("../config/db", () => ({
  query: jest.fn(),
  connect: jest.fn(),
  on: jest.fn(),
  end: jest.fn(),
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../server");
const pool = require("../config/db");

const createToken = (role = "admin") => {
  return jwt.sign(
    { id: 1, companyId: 1, role },
    process.env.JWT_SECRET
  );
};

const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  mockClient.query.mockReset();
  pool.query.mockReset();
  pool.connect.mockReset();
  pool.connect.mockResolvedValue(mockClient);
});

// STOCK IN

describe("Stock API - Stock In", () => {
  test("should reject stock addition without authentication", async () => {
    const response = await request(app)
      .post("/api/stock/in")
      .send({ productId: 1, quantity: 10 });

    expect(response.statusCode).toBe(401);
  });

  test("should reject an invalid product ID", async () => {
    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: -1, quantity: 10 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid product ID");
  });

  test("should reject a non-positive stock quantity", async () => {
    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, quantity: 0 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Quantity must be a positive integer"
    );
  });

  test("should reject a non-integer stock quantity", async () => {
    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, quantity: 2.5 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Quantity must be a positive integer"
    );
  });

  test("should reject a non-integer product ID", async () => {
    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1.5, quantity: 5 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid product ID");
  });

  test("should reject a non-string reason", async () => {
    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        productId: 1,
        quantity: 5,
        reason: 123,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Reason must be a string");
  });

  test("should add stock successfully", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 10 }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 15 }],
      })
      .mockResolvedValueOnce({
        rows: [{
          id: 1,
          product_id: 1,
          movement_type: "stock_in",
          quantity_change: 5,
        }],
      })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        productId: 1,
        quantity: 5,
        reason: "New stock received",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe("Stock added successfully");
    expect(response.body.product.quantity).toBe(15);
    expect(response.body.movement.movement_type).toBe("stock_in");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should return 404 when product does not exist", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 999, quantity: 5 });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Product not found");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should handle database errors during stock addition", async () => {
    mockClient.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, quantity: 5 });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to add stock");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should handle rollback errors during stock addition", async () => {
    mockClient.query
      .mockRejectedValueOnce(new Error("Database error"))
      .mockRejectedValueOnce(new Error("Rollback error"));

    const response = await request(app)
      .post("/api/stock/in")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, quantity: 5 });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to add stock");
    expect(mockClient.release).toHaveBeenCalled();
  });
});

// STOCK OUT

describe("Stock API - Stock Out", () => {
  test("should reject stock removal without authentication", async () => {
    const response = await request(app)
      .post("/api/stock/out")
      .send({ productId: 1, quantity: 5 });

    expect(response.statusCode).toBe(401);
  });

  test("should reject invalid quantity for staff", async () => {
    const response = await request(app)
      .post("/api/stock/out")
      .set("Authorization", `Bearer ${createToken("staff")}`)
      .send({ productId: 1, quantity: 0 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Quantity must be a positive integer"
    );
  });

  test("should reject a non-integer stock quantity", async () => {
    const response = await request(app)
      .post("/api/stock/out")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, quantity: 2.5 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Quantity must be a positive integer"
    );
  });

  test("should reject a non-string reason", async () => {
    const response = await request(app)
      .post("/api/stock/out")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        productId: 1,
        quantity: 5,
        reason: 123,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Reason must be a string");
  });

  test("should remove stock successfully", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 15 }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 10 }],
      })
      .mockResolvedValueOnce({
        rows: [{
          id: 1,
          product_id: 1,
          movement_type: "stock_out",
          quantity_change: -5,
        }],
      })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/out")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        productId: 1,
        quantity: 5,
        reason: "Customer order",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe("Stock removed successfully");
    expect(response.body.product.quantity).toBe(10);
    expect(response.body.movement.movement_type).toBe("stock_out");
    expect(response.body.movement.quantity_change).toBe(-5);
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should return 404 when product does not exist", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/out")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 999, quantity: 5 });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Product not found");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should reject stock removal when stock is insufficient", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 3 }],
      })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/out")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, quantity: 5 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Insufficient stock available");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should handle database errors during stock removal", async () => {
    mockClient.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .post("/api/stock/out")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, quantity: 5 });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to remove stock");
    expect(mockClient.release).toHaveBeenCalled();
  });
});

// STOCK ADJUSTMENT

describe("Stock API - Stock Adjustment", () => {
  test("should reject stock adjustment without authentication", async () => {
    const response = await request(app)
      .post("/api/stock/adjustment")
      .send({ productId: 1, newQuantity: 20 });

    expect(response.statusCode).toBe(401);
  });

  test("should reject an invalid product ID", async () => {
    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: -1, newQuantity: 20 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid product ID");
  });

  test("should reject stock adjustment for staff", async () => {
    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken("staff")}`)
      .send({ productId: 1, newQuantity: 20 });

    expect(response.statusCode).toBe(403);
  });

  test("should reject a negative new quantity", async () => {
    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, newQuantity: -5 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "New quantity must be a non-negative integer"
    );
  });

  test("should reject a non-integer new quantity", async () => {
    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, newQuantity: 2.5 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "New quantity must be a non-negative integer"
    );
  });

  test("should reject a non-string reason", async () => {
    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        productId: 1,
        newQuantity: 20,
        reason: 123,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Reason must be a string");
  });

  test("should return 404 when product does not exist", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 999, newQuantity: 20 });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Product not found");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should allow zero as a new quantity", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 5 }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 0 }],
      })
      .mockResolvedValueOnce({
        rows: [{
          id: 1,
          product_id: 1,
          movement_type: "adjustment",
          quantity_change: -5,
        }],
      })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, newQuantity: 0 });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Stock adjusted successfully");
    expect(response.body.product.quantity).toBe(0);
    expect(response.body.movement.quantity_change).toBe(-5);
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should adjust stock successfully", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 10 }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 20 }],
      })
      .mockResolvedValueOnce({
        rows: [{
          id: 1,
          product_id: 1,
          movement_type: "adjustment",
          quantity_change: 10,
        }],
      })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        productId: 1,
        newQuantity: 20,
        reason: "Stock correction",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Stock adjusted successfully");
    expect(response.body.product.quantity).toBe(20);
    expect(response.body.movement.movement_type).toBe("adjustment");
    expect(response.body.movement.quantity_change).toBe(10);
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should reject adjustment when new quantity is same as current stock", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, name: "Test Product", quantity: 10 }],
      })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, newQuantity: 10 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "New quantity is the same as current stock"
    );
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should handle database errors during stock adjustment", async () => {
    mockClient.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .post("/api/stock/adjustment")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ productId: 1, newQuantity: 20 });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to adjust stock");
    expect(mockClient.release).toHaveBeenCalled();
  });
});

// STOCK MOVEMENTS

describe("Stock API - Stock Movements", () => {
  test("should retrieve stock movement history", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{
        id: 1,
        product_id: 1,
        movement_type: "stock_in",
        quantity_change: 5,
      }],
    });

    const response = await request(app)
      .get("/api/stock/movements")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.count).toBe(1);
    expect(response.body.movements).toHaveLength(1);
  });

  test("should handle database errors when retrieving stock movements", async () => {
    pool.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .get("/api/stock/movements")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Failed to retrieve stock movement history"
    );
  });
});

// LOW STOCK

describe("Stock API - Low Stock", () => {
  test("should retrieve low stock products", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{
        id: 1,
        name: "Test Product",
        quantity: 3,
        low_stock_threshold: 5,
      }],
    });

    const response = await request(app)
      .get("/api/stock/low-stock")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.count).toBe(1);
    expect(response.body.products).toHaveLength(1);
  });

  test("should handle database errors when retrieving low stock products", async () => {
    pool.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .get("/api/stock/low-stock")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Failed to retrieve low stock products"
    );
  });
});
