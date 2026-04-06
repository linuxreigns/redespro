import type { Express, Request, Response, NextFunction, RequestHandler } from "express";
import crypto from "crypto";

// Extend Express types
declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      firstName?: string | null;
      lastName?: string | null;
      profileImageUrl?: string | null;
      claims: {
        sub: string;
        email: string;
      };
    }
  }
}

/**
 * Validate request origin for CSRF protection
 */
function validateOrigin(req: any): boolean {
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = req.headers["x-forwarded-host"] || req.headers.host;

  if (!origin && !referer) {
    return true;
  }

  const allowedHost = host?.split(":")[0];

  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.hostname !== allowedHost) {
        return false;
      }
    } catch {
      return false;
    }
  }

  if (referer && !origin) {
    try {
      const refererUrl = new URL(referer);
      if (refererUrl.hostname !== allowedHost) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * Verify CSRF token from cookie and header
 */
export function verifyCsrfToken(req: any, res: any, next: any) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  if (!validateOrigin(req)) {
    console.warn("[CSRF][blocked-origin]", {
      method: req.method,
      path: req.path,
      origin: req.headers.origin,
      referer: req.headers.referer,
      host: req.headers.host,
      forwardedHost: req.headers["x-forwarded-host"],
    });
    return res.status(403).json({ error: "Origen no permitido" });
  }

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers["x-csrf-token"];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    console.warn("[CSRF][invalid-token]", {
      method: req.method,
      path: req.path,
      hasCookieToken: Boolean(cookieToken),
      hasHeaderToken: Boolean(headerToken),
      tokenMatch: Boolean(cookieToken && headerToken && cookieToken === headerToken),
    });
    return res.status(403).json({ error: "Token CSRF inválido" });
  }

  next();
}

/**
 * Generate a new CSRF token
 */
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Sanitize text to prevent XSS attacks
 */
export function sanitizeText(text: string): string {
  if (!text) return "";
  return text
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

/**
 * Get auth middleware from emailPasswordAuth
 */
import { isAuthenticated as baseIsAuthenticated } from "../auth/emailPasswordAuth";
export const isAuthenticated = baseIsAuthenticated;
