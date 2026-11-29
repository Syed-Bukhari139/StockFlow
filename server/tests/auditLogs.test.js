const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("../config/db", () => ({
  query: jest.fn(),
  end: jest.fn().mockResolvedValue(undefined),
}));

const pool = require("../config/db");
const app = require("../server");

const createToken = (role = "admin") =>
  jwt.sign(
    {
      id: 1,
      userId: 1,
      companyId: 1,
      role,
    },
    process.env.JWT_SECRET
  );

describe("Audit Logs API", () => {
  const token = createToken();
  const managerToken = createToken("manager");
  const customerToken = createToken("customer");

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Authentication and authorisation", () => {
    it("should reject requests without a token", async () => {
      const response = await request(app).get("/api/audit-logs");

      expect(response.status).toBe(401);
    });

    it("should reject requests from unauthorised roles", async () => {
      const response = await request(app)
        .get("/api/audit-logs")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
      expect(pool.query).not.toHaveBeenCalled();
    });

    it("should allow managers to retrieve audit logs", async () => {
      pool.query
        .mockResolvedValueOnce({ rows: [{ count: "0" }] })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get("/api/audit-logs")
        .set("Authorization", `Bearer ${managerToken}`);

      expect(response.status).toBe(200);
    });
  });

  describe("GET /api/audit-logs", () => {
    it("should return audit logs with default pagination", async () => {
      const logs = [
        {
          id: 1,
          action: "CREATE",
          entity_type: "product",
          entity_id: 10,
          details: {},
          user_id: 1,
          user_name: "Admin",
          user_email: "admin@example.com",
        },
      ];

      pool.query
        .mockResolvedValueOnce({ rows: [{ count: "1" }] })
        .mockResolvedValueOnce({ rows: logs });

      const response = await request(app)
        .get("/api/audit-logs")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
        count: 1,
        auditLogs: logs,
      });

      expect(pool.query).toHaveBeenCalledTimes(2);
    });

    it("should support custom pagination", async () => {
      pool.query
        .mockResolvedValueOnce({ rows: [{ count: "25" }] })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get("/api/audit-logs?page=2&limit=5")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.page).toBe(2);
      expect(response.body.limit).toBe(5);
      expect(response.body.totalPages).toBe(5);

      expect(pool.query.mock.calls[1][1]).toEqual([1, 5, 5]);
    });

    it("should return an empty list when no logs exist", async () => {
      pool.query
        .mockResolvedValueOnce({ rows: [{ count: "0" }] })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get("/api/audit-logs")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(0);
      expect(response.body.totalPages).toBe(0);
      expect(response.body.auditLogs).toEqual([]);
    });

    it("should reject non-numeric page values", async () => {
      const response = await request(app)
        .get("/api/audit-logs?page=abc")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Page and limit must be positive integers"
      );
    });

    it("should reject non-numeric limit values", async () => {
      const response = await request(app)
        .get("/api/audit-logs?limit=abc")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should reject decimal pagination values", async () => {
      const response = await request(app)
        .get("/api/audit-logs?page=1.5")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should reject page zero", async () => {
      const response = await request(app)
        .get("/api/audit-logs?page=0")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should reject limit zero", async () => {
      const response = await request(app)
        .get("/api/audit-logs?limit=0")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should reject limits greater than 100", async () => {
      const response = await request(app)
        .get("/api/audit-logs?limit=101")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should reject unsafe integer pagination values", async () => {
      const response = await request(app)
        .get("/api/audit-logs?page=9007199254740992")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should reject invalid action filters", async () => {
      const response = await request(app)
        .get("/api/audit-logs?action=")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Invalid action or entity type filter"
      );
    });

    it("should reject invalid entity type filters", async () => {
      const response = await request(app)
        .get("/api/audit-logs?entityType=")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should apply action, entity type and date filters", async () => {
      pool.query
        .mockResolvedValueOnce({ rows: [{ count: "2" }] })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get(
          "/api/audit-logs?action=CREATE&entityType=product&startDate=2026-01-01&endDate=2026-01-31"
        )
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);

      expect(pool.query.mock.calls[0][1]).toEqual([
        1,
        "CREATE",
        "product",
        "2026-01-01",
        "2026-01-31",
      ]);

      expect(pool.query.mock.calls[1][1]).toEqual([
        1,
        "CREATE",
        "product",
        "2026-01-01",
        "2026-01-31",
        10,
        0,
      ]);
    });

    it("should trim action and entity type filters", async () => {
      pool.query
        .mockResolvedValueOnce({ rows: [{ count: "0" }] })
        .mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get("/api/audit-logs?action=%20CREATE%20&entityType=%20product%20")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(pool.query.mock.calls[0][1]).toEqual([
        1,
        "CREATE",
        "product",
      ]);
    });

    it.each([
      "2026-1-01",
      "01-01-2026",
      "2026-02-30",
      "2026-13-01",
      "invalid",
    ])("should reject invalid start date: %s", async (date) => {
      const response = await request(app)
        .get(`/api/audit-logs?startDate=${date}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Dates must use the valid YYYY-MM-DD format"
      );
    });

    it.each([
      "2026-1-01",
      "2026-02-30",
      "2026-13-01",
      "invalid",
    ])("should reject invalid end date: %s", async (date) => {
      const response = await request(app)
        .get(`/api/audit-logs?endDate=${date}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should reject a start date later than the end date", async () => {
      const response = await request(app)
        .get(
          "/api/audit-logs?startDate=2026-02-01&endDate=2026-01-01"
        )
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Start date cannot be later than end date"
      );
    });

    it("should handle count query database errors", async () => {
      pool.query.mockRejectedValueOnce(new Error("Database error"));

      const response = await request(app)
        .get("/api/audit-logs")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe(
        "Server error while retrieving audit logs"
      );
    });

    it("should handle audit logs query database errors", async () => {
      pool.query
        .mockResolvedValueOnce({ rows: [{ count: "1" }] })
        .mockRejectedValueOnce(new Error("Database error"));

      const response = await request(app)
        .get("/api/audit-logs")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe(
        "Server error while retrieving audit logs"
      );
    });
  });

  describe("GET /api/audit-logs/:id", () => {
    it("should return a single audit log", async () => {
      const auditLog = {
        id: 1,
        action: "CREATE",
        entity_type: "product",
        entity_id: 10,
        details: {},
        user_id: 1,
        user_name: "Admin",
        user_email: "admin@example.com",
      };

      pool.query.mockResolvedValueOnce({
        rows: [auditLog],
      });

      const response = await request(app)
        .get("/api/audit-logs/1")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "success",
        auditLog,
      });

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining("AND al.company_id = $2"),
        ["1", 1]
      );
    });

    it("should reject a non-numeric audit log ID", async () => {
      const response = await request(app)
        .get("/api/audit-logs/abc")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Invalid audit log ID");
    });

    it("should reject audit log ID zero", async () => {
      const response = await request(app)
        .get("/api/audit-logs/0")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });

    it("should return 404 when the audit log does not exist", async () => {
      pool.query.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get("/api/audit-logs/999")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Audit log not found");
    });

    it("should handle database errors when retrieving one audit log", async () => {
      pool.query.mockRejectedValueOnce(new Error("Database error"));

      const response = await request(app)
        .get("/api/audit-logs/1")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe(
        "Server error while retrieving audit log"
      );
    });
  });
});
