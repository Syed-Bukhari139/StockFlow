const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../server");

describe("Authentication Middleware", () => {
  test("should reject requests without an authorization token", async () => {
    const response = await request(app).get("/api/protected");

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Access denied. No token provided"
    );
  });

  test("should reject requests with an invalid token", async () => {
    const response = await request(app)
      .get("/api/protected")
      .set("Authorization", "Bearer invalid.token.here");

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Invalid or expired token"
    );
  });

  test("should allow requests with a valid token", async () => {
    const token = jwt.sign(
      { id: 1, role: "admin" },
      process.env.JWT_SECRET
    );

    const response = await request(app)
      .get("/api/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.user.id).toBe(1);
  });
});
