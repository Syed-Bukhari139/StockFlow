const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../server");

describe("Role-Based Authorization", () => {
  test("should allow admin access to admin-only route", async () => {
    const token = jwt.sign(
      { id: 1, role: "admin" },
      process.env.JWT_SECRET
    );

    const response = await request(app)
      .get("/api/admin-only")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe(
      "Welcome Admin. You have access to this route."
    );
  });

  test("should deny staff access to admin-only route", async () => {
    const token = jwt.sign(
      { id: 2, role: "staff" },
      process.env.JWT_SECRET
    );

    const response = await request(app)
      .get("/api/admin-only")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(403);
    expect(response.body.message).toBe(
      "Access forbidden. You do not have permission"
    );
  });

  test("should allow manager access to manager-only route", async () => {
    const token = jwt.sign(
      { id: 3, role: "manager" },
      process.env.JWT_SECRET
    );

    const response = await request(app)
      .get("/api/manager-only")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe(
      "Welcome Manager. You have access to this route."
    );
  });
});
