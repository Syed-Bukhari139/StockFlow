const request = require("supertest");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

jest.mock("../config/db", () => ({
  query: jest.fn(),
  connect: jest.fn(),
  on: jest.fn(),
  end: jest.fn(),
}));

jest.mock("bcrypt", () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

const pool = require("../config/db");
const app = require("../server");

const user = {
  id: 1,
  company_id: 1,
  name: "Test Admin",
  email: "admin@example.com",
  role: "admin",
};

const createClient = () => ({
  query: jest.fn(),
  release: jest.fn(),
});

describe("Authentication Routes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = "test-secret";
  });

  afterAll(() => {
    delete process.env.JWT_SECRET;
  });

  // =========================
  // REGISTER TESTS
  // =========================

  describe("POST /api/auth/register", () => {
    test("should reject registration when required fields are missing", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
        });

      expect(response.status).toBe(400);
    });

    test("should reject a password shorter than 8 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
          name: "Test Admin",
          email: "admin@example.com",
          password: "12345",
        });

      expect(response.status).toBe(400);
    });

    test("should reject registration when JWT_SECRET is missing", async () => {
      delete process.env.JWT_SECRET;

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
          name: "Test Admin",
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(500);
    });

    test("should register a company and admin account successfully", async () => {
      const client = createClient();

      pool.connect.mockResolvedValueOnce(client);

      client.query
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // Existing user check
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Company insert
        .mockResolvedValueOnce({ rows: [user] }) // User insert
        .mockResolvedValueOnce({ rows: [] }); // COMMIT

      bcrypt.hash.mockResolvedValueOnce("hashed-password");

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
          name: "Test Admin",
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(201);
      expect(response.body.token).toBeDefined();
      expect(response.body.user).toBeDefined();

      expect(bcrypt.hash).toHaveBeenCalledWith(
        "password123",
        expect.any(Number)
      );

      expect(client.release).toHaveBeenCalled();
    });

    test("should trim registration fields", async () => {
      const client = createClient();

      pool.connect.mockResolvedValueOnce(client);

      client.query
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // Existing user check
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Company insert
        .mockResolvedValueOnce({ rows: [user] }) // User insert
        .mockResolvedValueOnce({ rows: [] }); // COMMIT

      bcrypt.hash.mockResolvedValueOnce("hashed-password");

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "  Test Company  ",
          name: "  Test Admin  ",
          email: "  ADMIN@example.com  ",
          password: "password123",
        });

      expect(response.status).toBe(201);

      expect(client.query).toHaveBeenCalledWith(
        expect.stringContaining("SELECT"),
        expect.arrayContaining(["admin@example.com"])
      );

      expect(client.release).toHaveBeenCalled();
    });

    test("should reject an existing email", async () => {
      const client = createClient();

      pool.connect.mockResolvedValueOnce(client);

      client.query
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }); // Existing email found

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
          name: "Test Admin",
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(409);
      expect(client.release).toHaveBeenCalled();
    });

    test("should handle duplicate database email errors", async () => {
      const client = createClient();

      pool.connect.mockResolvedValueOnce(client);

      client.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockRejectedValueOnce({ code: "23505" });

      bcrypt.hash.mockResolvedValueOnce("hashed-password");

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
          name: "Test Admin",
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(409);
      expect(client.release).toHaveBeenCalled();
    });

    test("should handle database connection errors", async () => {
      pool.connect.mockRejectedValueOnce(
        new Error("Database connection failed")
      );

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
          name: "Test Admin",
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(500);
    });

    test("should handle unexpected registration errors", async () => {
      const client = createClient();

      pool.connect.mockResolvedValueOnce(client);

      client.query
        .mockResolvedValueOnce({ rows: [] })
        .mockRejectedValueOnce(new Error("Unexpected database error"));

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          companyName: "Test Company",
          name: "Test Admin",
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(500);
      expect(client.release).toHaveBeenCalled();
    });
  });

  // =========================
  // LOGIN TESTS
  // =========================

  describe("POST /api/auth/login", () => {
    test("should reject login when required fields are missing", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "admin@example.com",
        });

      expect(response.status).toBe(400);
    });

    test("should reject login when JWT_SECRET is missing", async () => {
      delete process.env.JWT_SECRET;

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(500);
    });

    test("should reject login when user does not exist", async () => {
      pool.query.mockResolvedValueOnce({
        rows: [],
      });

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: "password123",
        });

      expect(response.status).toBe(401);
    });

    test("should reject login when password is incorrect", async () => {
      pool.query.mockResolvedValueOnce({
        rows: [user],
      });

      bcrypt.compare.mockResolvedValueOnce(false);

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "admin@example.com",
          password: "wrongpassword",
        });

      expect(response.status).toBe(401);
    });

    test("should login successfully with valid credentials", async () => {
      pool.query.mockResolvedValueOnce({
        rows: [user],
      });

      bcrypt.compare.mockResolvedValueOnce(true);

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(200);
      expect(response.body.token).toBeDefined();
      expect(response.body.user).toBeDefined();

      const decoded = jwt.verify(
        response.body.token,
        process.env.JWT_SECRET
      );

      expect(decoded.id).toBe(user.id);
    });

    test("should handle database errors during login", async () => {
      pool.query.mockRejectedValueOnce(
        new Error("Database error")
      );

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "admin@example.com",
          password: "password123",
        });

      expect(response.status).toBe(500);
    });
  });
});
