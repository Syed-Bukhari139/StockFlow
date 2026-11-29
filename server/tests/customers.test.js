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

const customer = {
  id: 1,
  name: "Test Customer",
  email: "customer@example.com",
  phone: "01234567890",
  address: "London, UK",
};

beforeEach(() => {
  jest.clearAllMocks();
  pool.query.mockReset();
});

// CREATE CUSTOMER

describe("Customers API - Create Customer", () => {
  test("should reject request without authentication", async () => {
    const response = await request(app)
      .post("/api/customers")
      .send({ name: "Test Customer" });

    expect(response.statusCode).toBe(401);
  });

  test("should reject staff role", async () => {
    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken("staff")}`)
      .send({ name: "Test Customer" });

    expect(response.statusCode).toBe(403);
  });

  test("should reject missing customer name", async () => {
    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ email: "customer@example.com" });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Customer name is required"
    );
  });

  test("should reject empty customer name", async () => {
    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "   " });

    expect(response.statusCode).toBe(400);
  });

  test("should reject non-string customer name", async () => {
    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: 123 });

    expect(response.statusCode).toBe(400);
  });

  test("should reject non-string email", async () => {
    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Test Customer", email: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Email must be a valid string"
    );
  });

  test("should reject non-string phone", async () => {
    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Test Customer", phone: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Phone must be a valid string"
    );
  });

  test("should reject non-string address", async () => {
    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Test Customer", address: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Address must be a valid string"
    );
  });

  test("should create a customer successfully", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [customer],
    });

    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken("manager")}`)
      .send({
        name: "Test Customer",
        email: "customer@example.com",
        phone: "01234567890",
        address: "London, UK",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe(
      "Customer created successfully"
    );
    expect(response.body.customer).toEqual(customer);

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO customers"),
      [
        1,
        "Test Customer",
        "customer@example.com",
        "01234567890",
        "London, UK",
      ]
    );
  });

  test("should trim customer fields and allow optional fields to be empty", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [customer],
    });

    await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        name: "  Test Customer  ",
        email: "  ",
        phone: "  ",
        address: "  ",
      });

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO customers"),
      [1, "Test Customer", null, null, null]
    );
  });

  test("should allow null optional fields", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [customer],
    });

    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        name: "Test Customer",
        email: null,
        phone: null,
        address: null,
      });

    expect(response.statusCode).toBe(201);
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO customers"),
      [1, "Test Customer", null, null, null]
    );
  });

  test("should handle database errors", async () => {
    pool.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Test Customer" });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Server error while creating customer"
    );
  });
});

// GET ALL CUSTOMERS

describe("Customers API - Get All Customers", () => {
  test("should reject request without authentication", async () => {
    const response = await request(app).get("/api/customers");

    expect(response.statusCode).toBe(401);
  });

  test("should retrieve company customers", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [customer],
    });

    const response = await request(app)
      .get("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.count).toBe(1);
    expect(response.body.customers).toEqual([customer]);

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE company_id = $1"),
      [1]
    );
  });

  test("should return an empty customer list", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app)
      .get("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.customers).toEqual([]);
  });

  test("should handle database errors", async () => {
    pool.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .get("/api/customers")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Server error while fetching customers"
    );
  });
});

// GET CUSTOMER BY ID

describe("Customers API - Get Customer By ID", () => {
  test("should reject invalid customer ID", async () => {
    const response = await request(app)
      .get("/api/customers/invalid")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid customer ID");
  });

  test("should reject zero customer ID", async () => {
    const response = await request(app)
      .get("/api/customers/0")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(400);
  });

  test("should reject unsafe integer customer ID", async () => {
    const response = await request(app)
      .get("/api/customers/9007199254740992")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(400);
  });

  test("should retrieve a customer successfully", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [customer],
    });

    const response = await request(app)
      .get("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.customer).toEqual(customer);
  });

  test("should return 404 when customer does not exist", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app)
      .get("/api/customers/999")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Customer not found");
  });

  test("should handle database errors", async () => {
    pool.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .get("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Server error while fetching customer"
    );
  });
});

// UPDATE CUSTOMER

describe("Customers API - Update Customer", () => {
  test("should reject update without admin or manager role", async () => {
    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken("staff")}`)
      .send({ name: "Updated Customer" });

    expect(response.statusCode).toBe(403);
  });

  test("should reject invalid customer ID", async () => {
    const response = await request(app)
      .put("/api/customers/invalid")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Updated Customer" });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid customer ID");
  });

  test("should reject missing customer name", async () => {
    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ email: "updated@example.com" });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Customer name is required"
    );
  });

  test("should reject non-string email", async () => {
    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Updated Customer", email: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Email must be a valid string"
    );
  });

  test("should reject non-string phone", async () => {
    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Updated Customer", phone: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Phone must be a valid string"
    );
  });

  test("should reject non-string address", async () => {
    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Updated Customer", address: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Address must be a valid string"
    );
  });

  test("should update a customer successfully", async () => {
    const updatedCustomer = {
      ...customer,
      name: "Updated Customer",
    };

    pool.query.mockResolvedValueOnce({
      rows: [updatedCustomer],
    });

    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken("manager")}`)
      .send({
        name: "Updated Customer",
        email: "updated@example.com",
        phone: "07123456789",
        address: "Manchester, UK",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe(
      "Customer updated successfully"
    );
    expect(response.body.customer).toEqual(updatedCustomer);

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE customers"),
      [
        "Updated Customer",
        "updated@example.com",
        "07123456789",
        "Manchester, UK",
        "1",
        1,
      ]
    );
  });

  test("should trim fields and convert empty optional fields to null", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [customer],
    });

    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        name: "  Updated Customer  ",
        email: "  ",
        phone: "  ",
        address: "  ",
      });

    expect(response.statusCode).toBe(200);
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE customers"),
      ["Updated Customer", null, null, null, "1", 1]
    );
  });

  test("should return 404 when customer does not exist", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app)
      .put("/api/customers/999")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Updated Customer" });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Customer not found");
  });

  test("should handle database errors", async () => {
    pool.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .put("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Updated Customer" });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Server error while updating customer"
    );
  });
});

// DELETE CUSTOMER

describe("Customers API - Delete Customer", () => {
  test("should reject deletion without admin role", async () => {
    const response = await request(app)
      .delete("/api/customers/1")
      .set("Authorization", `Bearer ${createToken("manager")}`);

    expect(response.statusCode).toBe(403);
  });

  test("should reject invalid customer ID", async () => {
    const response = await request(app)
      .delete("/api/customers/invalid")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid customer ID");
  });

  test("should delete a customer successfully", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1, name: "Test Customer" }],
    });

    const response = await request(app)
      .delete("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe(
      "Customer deleted successfully"
    );
    expect(response.body.customer).toEqual({
      id: 1,
      name: "Test Customer",
    });
  });

  test("should return 404 when customer does not exist", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app)
      .delete("/api/customers/999")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Customer not found");
  });

  test("should handle database errors", async () => {
    pool.query.mockRejectedValueOnce(
      new Error("Database error")
    );

    const response = await request(app)
      .delete("/api/customers/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Server error while deleting customer"
    );
  });
});
