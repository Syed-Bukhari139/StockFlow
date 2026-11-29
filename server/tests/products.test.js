jest.mock("../config/db", () => ({
  query: jest.fn(),
  on: jest.fn(),
  end: jest.fn().mockResolvedValue(undefined),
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

const auth = (role = "admin") => ({
  Authorization: `Bearer ${createToken(role)}`,
});

const validProduct = {
  name: "Test Product",
  sku: "TEST-001",
  price: 25,
};

const validUpdate = {
  name: "Updated Product",
  sku: "UPDATED-001",
  price: 35,
  lowStockThreshold: 5,
  categoryId: null,
  description: "Updated description",
};

beforeEach(() => {
  jest.clearAllMocks();
});

// CREATE PRODUCT

describe("Products API - Create Product", () => {
  test("should reject creation without authentication", async () => {
    const response = await request(app)
      .post("/api/products")
      .send(validProduct);

    expect(response.statusCode).toBe(401);
  });

  test("should reject creation by staff", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken("staff")}`)
      .send(validProduct);

    expect(response.statusCode).toBe(403);
  });

  test("should allow a manager to create a product", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1, ...validProduct }],
    });

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken("manager")}`)
      .send(validProduct);

    expect(response.statusCode).toBe(201);
  });

  test("should reject missing required fields", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({
        name: "Test Product",
        sku: "TEST-001",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Name, SKU, and price are required"
    );
  });

  test("should reject an empty product name", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validProduct, name: "   " });

    expect(response.statusCode).toBe(400);
  });

  test("should reject an empty SKU", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validProduct, sku: "   " });

    expect(response.statusCode).toBe(400);
  });

  test.each([-10, "invalid"])(
    "should reject invalid price: %s",
    async (price) => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${createToken()}`)
        .send({ ...validProduct, price });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Price must be a valid non-negative number"
      );
    }
  );

  test.each([-1, 1.5, "invalid"])(
    "should reject invalid low stock threshold: %s",
    async (lowStockThreshold) => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${createToken()}`)
        .send({ ...validProduct, lowStockThreshold });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Low stock threshold must be a non-negative integer"
      );
    }
  );

  test("should reject a non-string description", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validProduct, description: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Description must be a string"
    );
  });

  test("should reject an invalid category ID", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validProduct, categoryId: -1 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid category ID");
  });

  test("should reject a non-numeric category ID", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validProduct, categoryId: "abc" });

    expect(response.statusCode).toBe(400);
  });

  test("should reject a category that does not belong to the company", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validProduct, categoryId: 99 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid category");
  });

  test("should create a product successfully", async () => {
    const product = {
      id: 1,
      company_id: 1,
      ...validProduct,
      quantity: 0,
      low_stock_threshold: 10,
    };

    pool.query.mockResolvedValueOnce({ rows: [product] });

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validProduct);

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe(
      "Product created successfully"
    );
    expect(response.body.product.sku).toBe("TEST-001");
  });

  test("should create a product with a valid category", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 2 }] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, ...validProduct, category_id: 2 }],
      });

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validProduct, categoryId: 2 });

    expect(response.statusCode).toBe(201);
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test("should return 409 when SKU already exists", async () => {
    pool.query.mockRejectedValueOnce({ code: "23505" });

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validProduct);

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe(
      "A product with this SKU already exists"
    );
  });

  test("should return 500 when product creation fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validProduct);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to create product");
  });
});

// GET ALL PRODUCTS

describe("Products API - Get Products", () => {
  test("should return all products for the authenticated company", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          name: "Test Product",
          sku: "TEST-001",
          price: 25,
          quantity: 10,
          category_name: "Electronics",
        },
      ],
    });

    const response = await request(app)
      .get("/api/products")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.count).toBe(1);
    expect(response.body.products[0].sku).toBe("TEST-001");
  });

  test("should return an empty products list", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .get("/api/products")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.products).toEqual([]);
  });

  test("should return 500 when retrieving products fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .get("/api/products")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Failed to retrieve products"
    );
  });
});

// GET PRODUCT BY ID

describe("Products API - Get Product by ID", () => {
  test("should return a product by its ID", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          company_id: 1,
          name: "Test Product",
          sku: "TEST-001",
          price: 25,
          quantity: 10,
        },
      ],
    });

    const response = await request(app)
      .get("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.product.id).toBe(1);
  });

  test("should return 404 when product does not exist", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .get("/api/products/999")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Product not found");
  });

  test.each(["abc", "0", "-1"])(
    "should reject invalid product ID: %s",
    async (id) => {
      const response = await request(app)
        .get(`/api/products/${id}`)
        .set("Authorization", `Bearer ${createToken()}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("Invalid product ID");
    }
  );

  test("should return 500 when retrieving a product fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .get("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe(
      "Failed to retrieve product"
    );
  });
});

// UPDATE PRODUCT

describe("Products API - Update Product", () => {
  test("should update a product successfully", async () => {
    const updatedProduct = {
      id: 1,
      company_id: 1,
      ...validUpdate,
    };

    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockResolvedValueOnce({ rows: [updatedProduct] });

    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validUpdate);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.product.name).toBe("Updated Product");
  });

  test("should allow a manager to update a product", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id: 1, ...validUpdate }] });

    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken("manager")}`)
      .send(validUpdate);

    expect(response.statusCode).toBe(200);
  });

  test("should deny staff from updating a product", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken("staff")}`)
      .send(validUpdate);

    expect(response.statusCode).toBe(403);
  });

  test("should reject an invalid product ID", async () => {
    const response = await request(app)
      .put("/api/products/abc")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validUpdate);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid product ID");
  });

  test("should reject missing required update fields", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ name: "Updated Product" });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Name, SKU, price, low stock threshold, and category ID are required"
    );
  });

  test("should reject a negative update price", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, price: -1 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Price must be a valid non-negative number"
    );
  });

  test("should reject an invalid update category ID", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, categoryId: -1 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid category ID");
  });

  test("should reject an invalid update threshold", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, lowStockThreshold: -1 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Low stock threshold must be a non-negative integer"
    );
  });

  test("should reject an empty product name", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, name: "   " });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Product name and SKU must be non-empty strings"
    );
  });

  test("should reject a non-string SKU", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, sku: 123 });

    expect(response.statusCode).toBe(400);
  });

  test("should reject a non-string description", async () => {
    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, description: 123 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Description must be a string");
  });

  test("should return 404 when updating a non-existing product", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .put("/api/products/999")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validUpdate);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Product not found");
  });

  test("should reject a category that does not belong to the company", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, categoryId: 99 });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid category");
  });

  test("should update a product with a valid category", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id: 2 }] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, ...validUpdate, category_id: 2 }],
      });

    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send({ ...validUpdate, categoryId: 2 });

    expect(response.statusCode).toBe(200);
    expect(pool.query).toHaveBeenCalledTimes(3);
  });

  test("should return 409 when updated SKU already exists", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockRejectedValueOnce({ code: "23505" });

    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validUpdate);

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe(
      "A product with this SKU already exists"
    );
  });

  test("should return 500 when updating a product fails", async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`)
      .send(validUpdate);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to update product");
  });
});

// DELETE PRODUCT

describe("Products API - Delete Product", () => {
  test("should delete a product successfully", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1 }],
    });

    const response = await request(app)
      .delete("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Product deleted successfully");
  });

  test("should reject deletion by staff", async () => {
    const response = await request(app)
      .delete("/api/products/1")
      .set("Authorization", `Bearer ${createToken("staff")}`);

    expect(response.statusCode).toBe(403);
  });

  test("should reject deletion by manager", async () => {
    const response = await request(app)
      .delete("/api/products/1")
      .set("Authorization", `Bearer ${createToken("manager")}`);

    expect(response.statusCode).toBe(403);
  });

  test.each(["abc", "0", "-1"])(
    "should reject invalid product ID: %s",
    async (id) => {
      const response = await request(app)
        .delete(`/api/products/${id}`)
        .set("Authorization", `Bearer ${createToken()}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("Invalid product ID");
    }
  );

  test("should return 404 when deleting a non-existing product", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .delete("/api/products/999")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Product not found");
  });

  test("should return 409 when product is linked to orders or stock movements", async () => {
    pool.query.mockRejectedValueOnce({ code: "23503" });

    const response = await request(app)
      .delete("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe(
      "Cannot delete a product linked to stock movements or orders"
    );
  });

  test("should return 500 when deleting a product fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("Database error"));

    const response = await request(app)
      .delete("/api/products/1")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Failed to delete product");
  });
});
