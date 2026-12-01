const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: { sslmode: "require" },
});

pool.on("error", (error) => {
  console.error("Unexpected database error:", error);
});

module.exports = pool;
