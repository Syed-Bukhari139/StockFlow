const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// All category routes require authentication
router.use(authMiddleware);

// Get categories belonging to the authenticated user's company
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name
       FROM categories
       WHERE company_id = $1
       ORDER BY name ASC`,
      [req.user.companyId]
    );

    res.status(200).json({
      status: "success",
      count: result.rows.length,
      categories: result.rows,
    });
  } catch (error) {
    console.error("Get categories error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve categories",
    });
  }
});

module.exports = router;

