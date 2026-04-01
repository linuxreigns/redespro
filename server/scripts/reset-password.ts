/**
 * Script para resetear contraseña de usuario
 * Uso: npx tsx server/scripts/reset-password.ts <email> <nueva-contraseña>
 */

import "dotenv/config";
import { db } from "../db";
import { users } from "../../shared/models/auth";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

async function resetPassword(email: string, newPassword: string) {
  try {
    // Buscar usuario
    const [user] = await db.select().from(users).where(eq(users.email, email));
    
    if (!user) {
      console.error(`❌ No se encontró usuario con email: ${email}`);
      process.exit(1);
    }

    console.log(`✓ Usuario encontrado: ${user.firstName} ${user.lastName} (${user.email})`);

    // Hashear nueva contraseña
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    console.log(`✓ Contraseña hasheada con bcrypt (rounds: ${SALT_ROUNDS})`);

    // Actualizar contraseña y limpiar tokens de reset
    await db
      .update(users)
      .set({
        passwordHash,
        passwordResetToken: null,
        passwordResetTokenExpires: null,
        updatedAt: new Date(),
      })
      .where(eq(users.email, email));

    console.log(`✓ Contraseña actualizada exitosamente`);
    console.log(`\n✅ El usuario ${email} ahora puede iniciar sesión con la nueva contraseña`);
    
  } catch (error) {
    console.error("❌ Error al resetear contraseña:", error);
    process.exit(1);
  } finally {
    // Cerrar conexión
    const { pool } = await import("../db");
    await pool.end();
  }
}

// Ejecutar script
const email = process.argv[2];
const newPassword = process.argv[3];

if (!email || !newPassword) {
  console.error("❌ Uso: npx tsx server/scripts/reset-password.ts <email> <nueva-contraseña>");
  console.error("   Ejemplo: npx tsx server/scripts/reset-password.ts info@panamatematicas.com MiNuevaPass123");
  process.exit(1);
}

if (newPassword.length < 8) {
  console.error("❌ La contraseña debe tener al menos 8 caracteres");
  process.exit(1);
}

console.log(`\n🔄 Reseteando contraseña para: ${email}\n`);
resetPassword(email, newPassword);
