jest.mock("../config/db", () => ({
  query: jest.fn(),
  on: jest.fn(),
  end: jest.fn(),
}));

const request = require("supertest");
const app = require("../server");
const pool = require("../config/db");

describe("Database Test API", () => {
  test("should return successful database connection", async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ now: "2026-11-29T12:00:00.000Z" }],
    });

    const response = await request(app).get("/api/db-test");

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe(
      "Database connected successfully"
    );
  });

  test("should return an error when database connection fails", async () => {
  pool.query.mockRejectedValueOnce(
    new Error("Database connection failed")
  );

  const response = await request(app).get("/api/db-test");

  expect(response.statusCode).toBe(500);
  expect(response.body.status).toBe("error");
  expect(response.body.message).toBe(
    "Database connection failed"
  );
});
});
