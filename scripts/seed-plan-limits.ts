/**
 * Seed script para plan-limits
 * Ejecutar después de aplicar migraciones
 * 
 * Uso: npx tsx scripts/seed-plan-limits.ts
 */

import { drizzle } from "drizzle-orm/node-postgres";
import { planLimits } from "../shared/models/subscription";
import pkg from "pg";
const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

const plans = [
  {
    plan: "emprende",
    displayName: "EMPRENDE",
    description: "Todo lo que necesitas para empezar",
    tagline: "Perfecto para emprendedores individuales",
    maxBrands: 1,
    maxUsers: 1,
    maxSocialAccounts: 2,
    maxPostsPerMonth: 30,
    maxScheduleDays: 7,
    aiCaptionsPerMonth: 20,
    aiImagesPerMonth: 5,
    libraryFiles: 100,
    features: {
      multi_brand: false,
      multi_user: false,
      multi_account: false,
      ai_captions: true,
      ai_images: true,
      ai_hashtags: true,
      ai_assistant: false as const,
      ai_image_analysis: false,
      calendar_view: "weekly" as const,
      content_library: true,
      advanced_scheduling: false,
      basic_reports: true,
      advanced_reports: false,
      comparative_reports: false,
      white_label_reports: false,
      benchmark: false,
      team_management: false,
      advanced_roles: false,
      audit_log: false,
      api_access: false,
      webhooks: false,
      custom_integrations: false,
      email_support: true,
      chat_support: false,
      slack_support: false,
      priority_support: false,
      dedicated_manager: false,
    },
    pricing: {
      monthly: 25,
      annual: 250,
      currency: "USD",
      trial_days: 14,
      savings_annual: 2,
      savings_percentage: 17,
    },
    badge: null,
    recommended: false,
  },
  {
    plan: "crece",
    displayName: "CRECE",
    description: "El plan de los negocios que van en serio",
    tagline: "El favorito de los negocios que crecen",
    maxBrands: 3,
    maxUsers: 3,
    maxSocialAccounts: 6,
    maxPostsPerMonth: 120,
    maxScheduleDays: 30,
    aiCaptionsPerMonth: 100,
    aiImagesPerMonth: 30,
    libraryFiles: 1000,
    features: {
      multi_brand: true,
      multi_user: true,
      multi_account: true,
      ai_captions: true,
      ai_images: true,
      ai_hashtags: true,
      ai_assistant: "basic" as const,
      ai_image_analysis: false,
      calendar_view: "monthly" as const,
      content_library: true,
      advanced_scheduling: true,
      basic_reports: true,
      advanced_reports: true,
      comparative_reports: true,
      white_label_reports: false,
      benchmark: false,
      team_management: true,
      advanced_roles: false,
      audit_log: false,
      api_access: false,
      webhooks: false,
      custom_integrations: false,
      email_support: true,
      chat_support: true,
      slack_support: false,
      priority_support: false,
      dedicated_manager: false,
    },
    pricing: {
      monthly: 50,
      annual: 500,
      currency: "USD",
      trial_days: 14,
      savings_annual: 2,
      savings_percentage: 17,
    },
    badge: "MÁS POPULAR",
    recommended: true,
  },
  {
    plan: "domina",
    displayName: "DOMINA",
    description: "Sin límites. Sin compromisos. Domina tu industria.",
    tagline: "Para quienes quieren ser los mejores",
    maxBrands: null,
    maxUsers: 10,
    maxSocialAccounts: 20,
    maxPostsPerMonth: null,
    maxScheduleDays: 90,
    aiCaptionsPerMonth: null,
    aiImagesPerMonth: 100,
    libraryFiles: 10000,
    features: {
      multi_brand: true,
      multi_user: true,
      multi_account: true,
      ai_captions: true,
      ai_images: true,
      ai_hashtags: true,
      ai_assistant: "full" as const,
      ai_image_analysis: true,
      calendar_view: "quarterly" as const,
      content_library: true,
      advanced_scheduling: true,
      basic_reports: true,
      advanced_reports: true,
      comparative_reports: true,
      white_label_reports: true,
      benchmark: true,
      team_management: true,
      advanced_roles: true,
      audit_log: true,
      api_access: true,
      webhooks: true,
      custom_integrations: true,
      email_support: true,
      chat_support: true,
      slack_support: true,
      priority_support: true,
      dedicated_manager: true,
    },
    pricing: {
      monthly: 100,
      annual: 1000,
      currency: "USD",
      trial_days: 14,
      savings_annual: 2,
      savings_percentage: 17,
    },
    badge: null,
    recommended: false,
  },
];

async function seed() {
  console.log("🌱 Seeding plan-limits...");
  
  for (const plan of plans) {
    await db
      .insert(planLimits)
      .values(plan)
      .onConflictDoUpdate({
        target: planLimits.plan,
        set: {
          ...plan,
          updatedAt: new Date(),
        },
      });
    
    console.log(`✅ ${plan.displayName} seeded`);
  }
  
  console.log("✅ Seed completed!");
  await pool.end();
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
