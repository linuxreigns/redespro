import type { Express, Request, Response } from "express";
import { pool } from "../db";

export function registerHealthRoutes(app: Express) {
  /**
   * Liveness probe - checks if the server is running
   * Returns 200 if the server is up, regardless of dependencies
   */
  app.get("/health", (req: Request, res: Response) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  /**
   * Readiness probe - checks if the server is ready to accept traffic
   * Verifies database connectivity and critical services
   */
  app.get("/ready", async (req: Request, res: Response) => {
    const checks: Record<string, { status: "ok" | "error"; message?: string }> = {};
    let allHealthy = true;

    // Check database connection
    try {
      const client = await pool.connect();
      await client.query("SELECT 1");
      client.release();
      checks.database = { status: "ok" };
    } catch (error) {
      checks.database = { 
        status: "error", 
        message: error instanceof Error ? error.message : "Unknown error" 
      };
      allHealthy = false;
    }

    // Check environment variables
    const requiredEnvVars = ["DATABASE_URL", "SESSION_SECRET"];
    const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingEnvVars.length > 0) {
      checks.environment = { 
        status: "error", 
        message: `Missing env vars: ${missingEnvVars.join(", ")}` 
      };
      allHealthy = false;
    } else {
      checks.environment = { status: "ok" };
    }

    const status = allHealthy ? "ok" : "degraded";
    const statusCode = allHealthy ? 200 : 503;

    res.status(statusCode).json({
      status,
      timestamp: new Date().toISOString(),
      checks,
    });
  });
}
