const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("../config/db", () => ({
  query: jest.fn(),
  end: jest.fn().mockResolvedValue(undefined),
}));

const pool = require("../config/db");
const app = require("../server");

const createToken = (overrides = {}) => {
  return jwt.sign(
    {
      id: 1,
      companyId: 10,
      role: "admin",
      ...overrides,
    },
    process.env.JWT_SECRET
  );
};

describe("Categories API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /api/categories", () => {
    it("should reject requests without authentication", async () => {
      const response = await request(app).get("/api/categories");

      expect(response.status).toBe(401);
      expect(response.body.status).toBe("error");
    });

    it("should reject requests with an invalid token", async () => {
      const response = await request(app)
        .get("/api/categories")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.status).toBe("error");
    });

    it("should retrieve categories successfully", async () => {
      const categories = [
        { id: 1, name: "Electronics" },
        { id: 2, name: "Furniture" },
        { id: 3, name: "Stationery" },
      ];

      pool.query.mockResolvedValueOnce({
        rows: categories,
      });

      const response = await request(app)
        .get("/api/categories")
        .set("Authorization", `Bearer ${createToken()}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.count).toBe(3);
      expect(response.body.categories).toEqual(categories);

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("WHERE company_id = $1"),
        [10]
      );
    });

    it("should return an empty list when no categories exist", async () => {
      pool.query.mockResolvedValueOnce({
        rows: [],
      });

      const response = await request(app)
        .get("/api/categories")
        .set("Authorization", `Bearer ${createToken()}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("success");
      expect(response.body.count).toBe(0);
      expect(response.body.categories).toEqual([]);
    });

    it("should use the authenticated user's company ID", async () => {
      pool.query.mockResolvedValueOnce({
        rows: [{ id: 5, name: "Food" }],
      });

      const response = await request(app)
        .get("/api/categories")
        .set(
          "Authorization",
          `Bearer ${createToken({ companyId: 25 })}`
        );

      expect(response.status).toBe(200);

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("WHERE company_id = $1"),
        [25]
      );
    });

    it("should return 500 when the database query fails", async () => {
      pool.query.mockRejectedValueOnce(new Error("Database error"));

      const response = await request(app)
        .get("/api/categories")
        .set("Authorization", `Bearer ${createToken()}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: "error",
        message: "Failed to retrieve categories",
      });
    });
  });
});
