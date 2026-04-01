import "dotenv/config";
import { pool } from "../db";

async function testSession() {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT sess FROM sessions ORDER BY expire DESC LIMIT 3');
    console.log("Recent sessions:");
    result.rows.forEach((row, i) => {
      console.log(`${i + 1}:`, row.sess);
    });
    client.release();
  } catch (error) {
    console.error("Error:", error);
  } finally {
    // Don't end pool, just release client
  }
}

testSession();
