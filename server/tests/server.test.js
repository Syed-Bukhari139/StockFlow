const request = require("supertest");
const app = require("../server");

describe("StockFlow API", () => {
  test("GET / should return the welcome message", async () => {
    const response = await request(app).get("/");

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Welcome to StockFlow API");
  });

  test("GET /api/health should return healthy status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.message).toBe("StockFlow API is healthy");
  });
});
