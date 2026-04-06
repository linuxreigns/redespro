import bcrypt from "bcryptjs";
import session from "express-session";
import type { Express, RequestHandler, NextFunction, Request, Response } from "express";
import connectPg from "connect-pg-simple";
import { db } from "../db";
import { users, type User, type UpsertUser } from "../../shared/models/auth";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { emailService } from "../email/emailService";
import { registerSchema, loginSchema } from "../../shared/api-schemas";

const SALT_ROUNDS = 12;
const VERIFICATION_TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

// Interfaces for auth operations
export interface RegisterInput {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthUser {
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

// Extend Express session type
declare module "express-session" {
  interface Session {
    user?: AuthUser;
  }
}

declare global {
  namespace Express {
    interface User extends AuthUser {}
  }
}

function getSessionStore() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return sessionStore;
}

export function getSession() {
  const isDev = process.env.NODE_ENV !== "production";

  return session({
    secret: process.env.SESSION_SECRET!,
    store: getSessionStore(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // Always false in development (no HTTPS)
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
      path: "/",
    },
  });
}

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

async function createUser(userData: RegisterInput): Promise<User> {
  const passwordHash = await hashPassword(userData.password);
  
  const [user] = await db
    .insert(users)
    .values({
      email: userData.email,
      passwordHash,
      firstName: userData.firstName,
      lastName: userData.lastName,
    })
    .returning();
  
  return user;
}

async function findUserByEmail(email: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

async function findUserById(id: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user;
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use((req, res, next) => {
    // Copy user from session to req.user for compatibility
    if (req.session && req.session.user) {
      req.user = req.session.user;
    }
    next();
  });
}

export function registerAuthRoutes(app: Express) {
  // Register endpoint
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const parseResult = registerSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const { email, password, firstName, lastName } = parseResult.data;

      // Check if user already exists
      const existingUser = await findUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: "El email ya está registrado" });
      }

      // Create user
      const user = await createUser({ email, password, firstName, lastName });

      // Generate verification token
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_EXPIRY);

      await db
        .update(users)
        .set({
          emailVerificationToken: token,
          emailVerificationTokenExpires: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // Send verification email (don't block registration on this)
      emailService.sendVerificationEmail(user.email, token, user.firstName).catch((err) => {
        console.error("[Register] Error sending verification email:", err);
      });

      // Create session
      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        claims: {
          sub: user.id,
          email: user.email,
        },
      };

      if (req.session) {
        req.session.user = authUser;
      }

      res.status(201).json({
        user: {
          id: authUser.id,
          email: authUser.email,
          firstName: authUser.firstName,
          lastName: authUser.lastName,
        },
        requiresVerification: true,
        message: "Registro exitoso. Por favor verifica tu email para activar todas las funciones.",
      });
    } catch (error) {
      console.error("Register error:", error);
      res.status(500).json({ error: "Error al registrar usuario" });
    }
  });

  // Login endpoint
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const parseResult = loginSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const { email, password } = parseResult.data;
      console.log("[Login] Attempting login for:", email);

      // Find user
      const user = await findUserByEmail(email);
      if (!user) {
        console.log("[Login] User not found:", email);
        return res.status(401).json({ error: "Email o contraseña inválidos" });
      }

      // Verify password
      if (!user.passwordHash) {
        console.log("[Login] User has no password hash:", email);
        return res.status(401).json({ error: "Email o contraseña inválidos" });
      }

      const isValid = await verifyPassword(password, user.passwordHash);
      console.log("[Login] Password valid:", isValid);
      if (!isValid) {
        return res.status(401).json({ error: "Email o contraseña inválidos" });
      }

      // Create session
      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        claims: {
          sub: user.id,
          email: user.email,
        },
      };

      if (req.session) {
        req.session.user = authUser;
        console.log("[Login] Session created for user:", user.id);
        console.log("[Login] Session ID:", req.sessionID);
        console.log("[Login] Session saved:", !!req.session.user);
      } else {
        console.log("[Login] No session available!");
      }

      res.json({
        user: {
          id: authUser.id,
          email: authUser.email,
          firstName: authUser.firstName,
          lastName: authUser.lastName,
        },
      });
    } catch (error) {
      console.error("[Login] Error:", error);
      res.status(500).json({ error: "Error al iniciar sesión" });
    }
  });

  // Logout endpoint
  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.logout((err) => {
      if (req.session) {
        req.session.destroy((err) => {
          if (err) {
            console.error("Session destruction error:", err);
          }
        });
      }
      res.json({ success: true });
    });
  });

  // Get current user endpoint
  app.get("/api/auth/me", isAuthenticated, (req: Request, res: Response) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: "No autenticado" });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
      },
    });
  });
}

export const isAuthenticated: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Check if session exists and has user
  if (!req.session || !req.session.user) {
    console.warn("[Auth][unauthorized][no-session]", {
      method: req.method,
      path: req.path,
      hasSession: Boolean(req.session),
      hasSessionUser: Boolean(req.session?.user),
    });
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = req.session.user as AuthUser | undefined;
  if (!user || !user.id) {
    console.warn("[Auth][unauthorized][invalid-session-user]", {
      method: req.method,
      path: req.path,
      hasUser: Boolean(user),
      hasUserId: Boolean(user?.id),
    });
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Verify user still exists in database
  try {
    const dbUser = await findUserById(user.id);
    if (!dbUser) {
      // User no longer exists, clear session
      if (req.session) {
        req.session.destroy(() => {});
      }
      console.warn("[Auth][unauthorized][user-not-found]", {
        method: req.method,
        path: req.path,
        userId: user.id,
      });
      return res.status(401).json({ message: "Unauthorized" });
    }
  } catch (error) {
    console.error("Auth verification error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }

  return next();
};

// Helper to check if request is authenticated (for conditional UI)
export const isAuth = (req: Request): boolean => {
  return req.isAuthenticated?.() ?? false;
};
