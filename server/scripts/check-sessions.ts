import "dotenv/config";
import { db } from "../db";

async function checkSessions() {
  try {
    const result = await db.execute(`SELECT sid, expire FROM sessions LIMIT 5`);
    console.log("Sessions in DB:", result.rows);
  } catch (error) {
    console.error("Error:", error);
  } finally {
    const { pool } = await import("../db");
    await pool.end();
  }
}

checkSessions();
