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

const createToken = (role = "admin") =>
  jwt.sign(
    { id: 1, companyId: 1, role },
    process.env.JWT_SECRET
  );

const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

const order = {
  id: 1,
  company_id: 1,
  customer_id: 1,
  user_id: 1,
  order_number: "ORD-TEST-123",
  status: "pending",
  total_amount: "20.00",
  notes: "Test order",
};

const product = {
  id: 1,
  name: "Test Product",
  sku: "TEST-001",
  price: "10.00",
  quantity: 20,
};

const auth = (role = "admin") => ({
  Authorization: `Bearer ${createToken(role)}`,
});

const createOrderRequest = (body, role = "admin") =>
  request(app)
    .post("/api/orders")
    .set(auth(role))
    .send(body);

const mockClientResponses = (...responses) => {
  responses.forEach((response) => {
    mockClient.query.mockResolvedValueOnce(response);
  });
};

const validOrderBody = {
  customerId: 1,
  items: [{ productId: 1, quantity: 2 }],
};

beforeEach(() => {
  jest.clearAllMocks();

  mockClient.query.mockReset();
  mockClient.release.mockReset();

  pool.query.mockReset();
  pool.connect.mockReset();

  pool.connect.mockResolvedValue(mockClient);
});

// CREATE ORDER

describe("Orders API - Create Order", () => {
  test("should reject order creation without authentication", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(validOrderBody);

    expect(response.statusCode).toBe(401);
  });

  test("should reject invalid customer ID", async () => {
    const response = await createOrderRequest({
      ...validOrderBody,
      customerId: -1,
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "A valid customer ID is required"
    );
  });

  test("should reject decimal customer ID", async () => {
    const response = await createOrderRequest({
      ...validOrderBody,
      customerId: 1.5,
    });

    expect(response.statusCode).toBe(400);
  });

  test("should reject an order without items", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: [],
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Order must contain at least one item"
    );
  });

  test("should reject non-array items", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: "invalid",
    });

    expect(response.statusCode).toBe(400);
  });

  test("should reject non-string notes", async () => {
    const response = await createOrderRequest({
      ...validOrderBody,
      notes: 123,
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Notes must be a string");
  });

  test("should reject invalid product ID", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: [{ productId: -1, quantity: 2 }],
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Each item must have a valid product ID"
    );
  });

  test("should reject decimal product ID", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: [{ productId: 1.5, quantity: 2 }],
    });

    expect(response.statusCode).toBe(400);
  });

  test("should reject null order item", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: [null],
    });

    expect(response.statusCode).toBe(400);
  });

  test("should reject invalid quantity", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: [{ productId: 1, quantity: 0 }],
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Each item must have a positive whole-number quantity"
    );
  });

  test("should reject decimal quantity", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: [{ productId: 1, quantity: 1.5 }],
    });

    expect(response.statusCode).toBe(400);
  });

  test("should reject duplicate products", async () => {
    const response = await createOrderRequest({
      customerId: 1,
      items: [
        { productId: 1, quantity: 2 },
        { productId: 1, quantity: 3 },
      ],
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Duplicate products are not allowed in an order"
    );
  });

  test("should allow staff to create an order successfully", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [product] },
      { rows: [order] },
      { rows: [], rowCount: 1 },
      { rows: [{ id: 1 }], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [] }
    );

    const response = await createOrderRequest(
      {
        ...validOrderBody,
        notes: "  Test order  ",
      },
      "staff"
    );

    expect(response.statusCode).toBe(201);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe("Order created successfully");
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].subtotal).toBe("20.00");

    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should create an order without notes", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [product] },
      { rows: [order] },
      { rows: [], rowCount: 1 },
      { rows: [{ id: 1 }], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [] }
    );

    const response = await createOrderRequest(validOrderBody);

    expect(response.statusCode).toBe(201);
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO orders"),
      expect.arrayContaining([null])
    );
  });

  test("should convert whitespace-only notes to null", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [product] },
      { rows: [order] },
      { rows: [], rowCount: 1 },
      { rows: [{ id: 1 }], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [] }
    );

    const response = await createOrderRequest({
      ...validOrderBody,
      notes: "   ",
    });

    expect(response.statusCode).toBe(201);
  });

  test("should return 404 when customer does not exist", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [] },
      { rows: [] }
    );

    const response = await createOrderRequest({
      ...validOrderBody,
      customerId: 999,
    });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Customer not found");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should return 404 when a product does not exist", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [] },
      { rows: [] }
    );

    const response = await createOrderRequest({
      customerId: 1,
      items: [{ productId: 999, quantity: 2 }],
    });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe(
      "One or more products were not found"
    );
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should reject an order when stock is insufficient", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [{ ...product, quantity: 1 }] },
      { rows: [] }
    );

    const response = await createOrderRequest({
      ...validOrderBody,
      items: [{ productId: 1, quantity: 5 }],
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Insufficient stock for Test Product"
    );
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
  });

  test("should reject an order when its total is too large", async () => {
    const expensiveProduct = {
      ...product,
      price: "90071992547409.92",
    };

    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [expensiveProduct] },
      { rows: [] }
    );

    const response = await createOrderRequest({
      customerId: 1,
      items: [{ productId: 1, quantity: 2 }],
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Order total is too large");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
  });

  test("should handle database errors during order creation", async () => {
    pool.connect.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    const response = await createOrderRequest(validOrderBody);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to create order");
  });

  test("should roll back when order item insertion fails", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [product] },
      { rows: [order] }
    );

    mockClient.query.mockRejectedValueOnce(
      new Error("Order item insertion failed")
    );

    const response = await createOrderRequest(validOrderBody);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to create order");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should roll back when stock update affects no rows", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [product] },
      { rows: [order] },
      { rows: [], rowCount: 1 },
      { rows: [], rowCount: 0 },
      { rows: [] }
    );

    const response = await createOrderRequest(validOrderBody);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to create order");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
  });

  test("should safely handle rollback errors during order creation", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ id: 1 }] },
      { rows: [product] },
      { rows: [order] }
    );

    mockClient.query
      .mockRejectedValueOnce(new Error("Insert failed"))
      .mockRejectedValueOnce(new Error("Rollback failed"));

    const response = await createOrderRequest(validOrderBody);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to create order");
    expect(mockClient.release).toHaveBeenCalled();
  });
});

// GET ALL ORDERS

describe("Orders API - Get All Orders", () => {
  test("should reject request without authentication", async () => {
    const response = await request(app).get("/api/orders");

    expect(response.statusCode).toBe(401);
  });

  test("should retrieve company orders", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [order],
    });

    const response = await request(app)
      .get("/api/orders")
      .set(auth());

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.count).toBe(1);
    expect(response.body.orders).toHaveLength(1);
  });

  test("should return an empty order list", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .get("/api/orders")
      .set(auth());

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.orders).toEqual([]);
  });

  test("should handle database errors", async () => {
    pool.query.mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .get("/api/orders")
      .set(auth());

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to retrieve orders");
  });
});

// GET ORDER BY ID

describe("Orders API - Get Order By ID", () => {
  test("should reject invalid order ID", async () => {
    const response = await request(app)
      .get("/api/orders/invalid")
      .set(auth());

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid order ID");
  });

  test("should reject decimal order ID", async () => {
    const response = await request(app)
      .get("/api/orders/1.5")
      .set(auth());

    expect(response.statusCode).toBe(400);
  });

  test("should retrieve an order with its items", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [order] })
      .mockResolvedValueOnce({
        rows: [{
          id: 1,
          product_id: 1,
          product_name: "Test Product",
          quantity: 2,
          unit_price: "10.00",
          subtotal: "20.00",
        }],
      });

    const response = await request(app)
      .get("/api/orders/1")
      .set(auth());

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.order.id).toBe(1);
    expect(response.body.items).toHaveLength(1);
  });

  test("should return 404 when order does not exist", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .get("/api/orders/999")
      .set(auth());

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Order not found");
  });

  test("should handle database errors when retrieving an order", async () => {
    pool.query.mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .get("/api/orders/1")
      .set(auth());

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to retrieve order");
  });

  test("should handle errors when retrieving order items", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [order] })
      .mockRejectedValueOnce(new Error("Items query failed"));

    const response = await request(app)
      .get("/api/orders/1")
      .set(auth());

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to retrieve order");
  });
});

// UPDATE ORDER STATUS

describe("Orders API - Update Order Status", () => {
  test("should reject status update without admin or manager role", async () => {
    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth("staff"))
      .send({ status: "processing" });

    expect(response.statusCode).toBe(403);
  });

  test("should reject invalid order ID", async () => {
    const response = await request(app)
      .patch("/api/orders/invalid/status")
      .set(auth())
      .send({ status: "processing" });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid order ID");
  });

  test("should reject invalid status", async () => {
    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth())
      .send({ status: "cancelled" });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Status must be processing or completed"
    );
  });

  test("should update pending order to processing", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "pending" }] },
      { rows: [{ ...order, status: "processing" }], rowCount: 1 },
      { rows: [] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth("manager"))
      .send({ status: "processing" });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe(
      "Order status updated successfully"
    );
    expect(response.body.order.status).toBe("processing");
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should update processing order to completed", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "processing" }] },
      { rows: [{ ...order, status: "completed" }], rowCount: 1 },
      { rows: [] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth())
      .send({ status: "completed" });

    expect(response.statusCode).toBe(200);
    expect(response.body.order.status).toBe("completed");
  });

  test("should return 404 when order does not exist", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/999/status")
      .set(auth())
      .send({ status: "processing" });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Order not found");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should reject an invalid status transition", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "completed" }] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth())
      .send({ status: "processing" });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Invalid order status transition"
    );
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
  });

  test("should handle a failed order status update", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "pending" }] },
      { rows: [], rowCount: 0 },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth())
      .send({ status: "processing" });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Failed to update order status"
    );
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
  });

  test("should handle database errors during status update", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockRejectedValueOnce(new Error("Database error"))
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth())
      .send({ status: "processing" });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Failed to update order status"
    );
  });

  test("should handle connection errors during status update", async () => {
    pool.connect.mockRejectedValueOnce(
      new Error("Connection unavailable")
    );

    const response = await request(app)
      .patch("/api/orders/1/status")
      .set(auth())
      .send({ status: "processing" });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Failed to update order status"
    );
  });
});

// CANCEL ORDER

describe("Orders API - Cancel Order", () => {
  test("should reject cancellation without admin or manager role", async () => {
    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth("staff"));

    expect(response.statusCode).toBe(403);
  });

  test("should reject invalid order ID", async () => {
    const response = await request(app)
      .patch("/api/orders/invalid/cancel")
      .set(auth());

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid order ID");
  });

  test("should return 404 when order does not exist", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/999/cancel")
      .set(auth());

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Order not found");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should reject an already cancelled order", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "cancelled" }] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth());

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Order is already cancelled");
  });

  test("should reject cancellation of a completed order", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "completed" }] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth());

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Completed orders cannot be cancelled"
    );
  });

  test("should cancel an order and restore stock", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "pending" }] },
      { rows: [{ product_id: 1, quantity: 2 }] },
      { rows: [{ id: 1 }], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [{ ...order, status: "cancelled" }], rowCount: 1 },
      { rows: [], rowCount: 1 },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth("manager"));

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe(
      "Order cancelled and stock restored successfully"
    );
    expect(response.body.order.status).toBe("cancelled");
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("should cancel an order containing no items", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "pending" }] },
      { rows: [] },
      { rows: [{ ...order, status: "cancelled" }], rowCount: 1 },
      { rows: [] },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth());

    expect(response.statusCode).toBe(200);
    expect(response.body.order.status).toBe("cancelled");
  });

  test("should handle a failed stock restoration", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "pending" }] },
      { rows: [{ product_id: 1, quantity: 2 }] },
      { rows: [], rowCount: 0 },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth());

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to cancel order");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
  });

  test("should handle a failed cancellation update", async () => {
    mockClientResponses(
      { rows: [] },
      { rows: [{ ...order, status: "pending" }] },
      { rows: [] },
      { rows: [], rowCount: 0 },
      { rows: [] }
    );

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth());

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to cancel order");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
  });

  test("should handle database errors during cancellation", async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockRejectedValueOnce(new Error("Database error"))
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth());

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to cancel order");
  });

  test("should handle connection errors during cancellation", async () => {
    pool.connect.mockRejectedValueOnce(
      new Error("Connection unavailable")
    );

    const response = await request(app)
      .patch("/api/orders/1/cancel")
      .set(auth());

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to cancel order");
  });
});
