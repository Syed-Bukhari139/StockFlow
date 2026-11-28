const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

// Authentication and role protection
router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager"));

// Validate YYYY-MM-DD dates
const isValidDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

// GET /api/audit-logs
// Retrieve company audit logs with pagination and filters
router.get("/", async (req, res) => {
  try {
    const pageValue = req.query.page ?? "1";
    const limitValue = req.query.limit ?? "10";

    if (
      typeof pageValue !== "string" ||
      !/^\d+$/.test(pageValue) ||
      typeof limitValue !== "string" ||
      !/^\d+$/.test(limitValue)
    ) {
      return res.status(400).json({
        status: "error",
        message: "Page and limit must be positive integers",
      });
    }

    const page = Number(pageValue);
    const limit = Number(limitValue);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        status: "error",
        message: "Invalid page or limit. Page must be at least 1 and limit must be between 1 and 100.",
      });
    }

    const { action, entityType, startDate, endDate } = req.query;

    if (
      (action !== undefined && (typeof action !== "string" || !action.trim())) ||
      (entityType !== undefined &&
        (typeof entityType !== "string" || !entityType.trim()))
    ) {
      return res.status(400).json({
        status: "error",
        message: "Invalid action or entity type filter",
      });
    }

    if (
      (startDate !== undefined && !isValidDate(startDate)) ||
      (endDate !== undefined && !isValidDate(endDate))
    ) {
      return res.status(400).json({
        status: "error",
        message: "Dates must use the valid YYYY-MM-DD format",
      });
    }

    if (startDate && endDate && startDate > endDate) {
      return res.status(400).json({
        status: "error",
        message: "Start date cannot be later than end date",
      });
    }

    const conditions = ["al.company_id = $1"];
    const queryParams = [req.user.companyId];

    if (action) {
      queryParams.push(action.trim());
      conditions.push(`al.action = $${queryParams.length}`);
    }

    if (entityType) {
      queryParams.push(entityType.trim());
      conditions.push(`al.entity_type = $${queryParams.length}`);
    }

    if (startDate) {
      queryParams.push(startDate);
      conditions.push(`al.created_at >= $${queryParams.length}::date`);
    }

    if (endDate) {
      queryParams.push(endDate);
      conditions.push(
        `al.created_at < ($${queryParams.length}::date + INTERVAL '1 day')`
      );
    }

    const whereClause = conditions.join(" AND ");
    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      `SELECT COUNT(*)
       FROM audit_logs al
       WHERE ${whereClause}`,
      queryParams
    );

    const logsResult = await pool.query(
      `SELECT
        al.id,
        al.action,
        al.entity_type,
        al.entity_id,
        al.details,
        al.created_at,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email
      FROM audit_logs al
      LEFT JOIN users u
        ON al.user_id = u.id
        AND u.company_id = al.company_id
      WHERE ${whereClause}
      ORDER BY al.created_at DESC, al.id DESC
      LIMIT $${queryParams.length + 1}
      OFFSET $${queryParams.length + 2}`,
      [...queryParams, limit, offset]
    );

    const total = Number.parseInt(countResult.rows[0].count, 10);

    return res.status(200).json({
      status: "success",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      count: logsResult.rows.length,
      auditLogs: logsResult.rows,
    });
  } catch (error) {
    console.error("Get audit logs error:", error);

    return res.status(500).json({
      status: "error",
      message: "Server error while retrieving audit logs",
    });
  }
});

// GET /api/audit-logs/:id
// Retrieve one audit log belonging to the user's company
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return res.status(400).json({
        status: "error",
        message: "Invalid audit log ID",
      });
    }

    const result = await pool.query(
      `SELECT
        al.id,
        al.action,
        al.entity_type,
        al.entity_id,
        al.details,
        al.created_at,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email
      FROM audit_logs al
      LEFT JOIN users u
        ON al.user_id = u.id
        AND u.company_id = al.company_id
      WHERE al.id = $1
        AND al.company_id = $2`,
      [id, req.user.companyId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Audit log not found",
      });
    }

    return res.status(200).json({
      status: "success",
      auditLog: result.rows[0],
    });
  } catch (error) {
    console.error("Get audit log error:", error);

    return res.status(500).json({
      status: "error",
      message: "Server error while retrieving audit log",
    });
  }
});

module.exports = router;

