import "dotenv/config";
import { db } from "../db";

async function createSessionsTable() {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS sessions (
        sid varchar PRIMARY KEY,
        sess json NOT NULL,
        expire timestamp(6) NOT NULL
      )
    `);
    
    // Create index on expire for cleanup
    await db.execute(`
      CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON sessions ("expire")
    `);
    
    console.log("✅ Sessions table created successfully");
  } catch (error) {
    console.error("❌ Error creating sessions table:", error);
  } finally {
    const { pool } = await import("../db");
    await pool.end();
  }
}

createSessionsTable();
