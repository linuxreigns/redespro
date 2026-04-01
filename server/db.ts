import { drizzle } from "drizzle-orm/node-postgres";
import pkg from "pg";
const { Pool } = pkg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

// Database connection pool configuration
// Adjust based on expected load and database capacity
const poolConfig = {
  connectionString: process.env.DATABASE_URL,
  // Maximum number of clients in the pool (default: 10)
  max: parseInt(process.env.DATABASE_POOL_MAX || "10", 10),
  // Maximum time a client can go idle before being removed (default: 30000ms)
  idleTimeoutMillis: parseInt(process.env.DATABASE_POOL_IDLE_TIMEOUT || "30000", 10),
  // Maximum time to wait for a connection from the pool (default: 5000ms)
  connectionTimeoutMillis: parseInt(process.env.DATABASE_POOL_CONNECTION_TIMEOUT || "5000", 10),
  // Allow keeping connections alive even if they're idle
  allowExitOnIdle: false,
} as any;

// SSL configuration for production databases
if (process.env.NODE_ENV === "production") {
  poolConfig.ssl = {
    rejectUnauthorized: false, // Required for some managed PostgreSQL services
  };
}

const pool = new Pool(poolConfig);

// Graceful shutdown handling
process.on("SIGINT", async () => {
  await pool.end();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await pool.end();
  process.exit(0);
});

// Error handling for pool
pool.on("error", (err, client) => {
  console.error("Unexpected error on idle client", err);
});

export const db = drizzle(pool);

// Export pool for direct access if needed (e.g., for health checks)
export { pool };
