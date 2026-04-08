/**
 * Migration Script: Assign Plans to Existing Users
 * 
 * Purpose: Migrate existing users from old plan structure (starter/pro) 
 * to new plan structure (emprende/crece/domina)
 * 
 * Usage: 
 *   npx tsx scripts/migrate-users-to-plans.ts
 * 
 * Dry run (no changes):
 *   npx tsx scripts/migrate-users-to-plans.ts --dry-run
 */

import { db } from "../server/db";
import { users, wooSubscriptions, type PlanType } from "../shared/models/auth";
import { eq } from "drizzle-orm";

// Migration mapping
const PLAN_MIGRATION_MAP: Record<string, PlanType> = {
  'starter': 'emprende',
  'pro': 'crece',
  // Add more mappings if needed
};

interface MigrationStats {
  totalUsers: number;
  usersWithSubscriptions: number;
  migrated: number;
  skipped: number;
  errors: number;
}

/**
 * Migrate old plan names to new plan names
 */
async function migratePlans(dryRun = false): Promise<MigrationStats> {
  const stats: MigrationStats = {
    totalUsers: 0,
    usersWithSubscriptions: 0,
    migrated: 0,
    skipped: 0,
    errors: 0,
  };

  console.log('🚀 Starting plan migration...');
  console.log(dryRun ? '⚠️  DRY RUN MODE - No changes will be made\n' : '');

  try {
    // Get all users
    const allUsers = await db.select().from(users);
    stats.totalUsers = allUsers.length;
    console.log(`📊 Total users found: ${stats.totalUsers}`);

    // Get all subscriptions
    const allSubscriptions = await db.select().from(wooSubscriptions);
    stats.usersWithSubscriptions = allSubscriptions.length;
    console.log(`📊 Total subscriptions found: ${stats.usersWithSubscriptions}\n`);

    // Migrate each subscription
    for (const subscription of allSubscriptions) {
      const oldPlan = subscription.plan;
      const newPlan = PLAN_MIGRATION_MAP[oldPlan];

      if (!newPlan) {
        console.log(`⏭️  Skipping subscription ${subscription.id} - Plan '${oldPlan}' not in migration map`);
        stats.skipped++;
        continue;
      }

      if (oldPlan === newPlan) {
        console.log(`⏭️  Skipping subscription ${subscription.id} - Already '${newPlan}'`);
        stats.skipped++;
        continue;
      }

      console.log(`🔄 Migrating subscription ${subscription.id}: ${oldPlan} → ${newPlan}`);

      if (!dryRun) {
        try {
          await db.update(wooSubscriptions)
            .set({ 
              plan: newPlan,
              updatedAt: new Date(),
              metadata: {
                ...((subscription.metadata as object) || {}),
                migratedFrom: oldPlan,
                migratedAt: new Date().toISOString(),
                migratedBy: 'script',
              },
            })
            .where(eq(wooSubscriptions.id, subscription.id));

          stats.migrated++;
          console.log(`✅ Successfully migrated ${subscription.id}\n`);
        } catch (error) {
          console.error(`❌ Error migrating ${subscription.id}:`, error);
          stats.errors++;
        }
      } else {
        stats.migrated++;
        console.log(`   [DRY RUN] Would update plan to '${newPlan}'\n`);
      }
    }

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 MIGRATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total users:              ${stats.totalUsers}`);
    console.log(`Total subscriptions:      ${stats.usersWithSubscriptions}`);
    console.log(`Migrated:                 ${stats.migrated}`);
    console.log(`Skipped:                  ${stats.skipped}`);
    console.log(`Errors:                   ${stats.errors}`);
    console.log('='.repeat(60));

    if (dryRun) {
      console.log('\n⚠️  This was a DRY RUN. No changes were made.');
      console.log('Run without --dry-run to apply changes.');
    } else {
      console.log('\n✅ Migration completed successfully!');
    }

    return stats;
  } catch (error) {
    console.error('❌ Fatal error during migration:', error);
    throw error;
  }
}

/**
 * Create default subscriptions for users without one
 */
async function createDefaultSubscriptions(dryRun = false): Promise<number> {
  console.log('\n📝 Creating default subscriptions for users without one...');

  const usersWithoutSubscription = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .leftJoin(wooSubscriptions, eq(users.id, wooSubscriptions.userId))
    .where(eq(wooSubscriptions.id, null as any));

  console.log(`Found ${usersWithoutSubscription.length} users without subscription`);

  let created = 0;

  for (const user of usersWithoutSubscription) {
    console.log(`Creating default subscription for ${user.email}`);

    if (!dryRun) {
      try {
        const trialEnd = new Date();
        trialEnd.setDate(trialEnd.getDate() + 30); // 30 day trial

        await db.insert(wooSubscriptions).values({
          userId: user.id,
          plan: 'emprende', // Default to EMPRENDE
          interval: 'monthly',
          status: 'active',
          currentPeriodStart: new Date(),
          currentPeriodEnd: trialEnd,
          metadata: {
            created_by: 'migration_script',
            created_at: new Date().toISOString(),
            note: 'Default subscription created during migration',
          },
        });

        created++;
        console.log(`✅ Created subscription for ${user.email}\n`);
      } catch (error) {
        console.error(`❌ Error creating subscription for ${user.email}:`, error);
      }
    } else {
      created++;
      console.log(`   [DRY RUN] Would create emprende subscription\n`);
    }
  }

  return created;
}

/**
 * Verify migration integrity
 */
async function verifyMigration(): Promise<void> {
  console.log('\n🔍 Verifying migration integrity...');

  const subscriptions = await db.select().from(wooSubscriptions);

  const planCounts: Record<string, number> = {
    emprende: 0,
    crece: 0,
    domina: 0,
  };

  for (const sub of subscriptions) {
    if (planCounts[sub.plan as keyof typeof planCounts] !== undefined) {
      planCounts[sub.plan as keyof typeof planCounts]++;
    } else {
      console.warn(`⚠️  Unknown plan type: ${sub.plan}`);
    }
  }

  console.log('\n📊 Plan distribution:');
  console.log(`  EMPRENDE: ${planCounts.emprende}`);
  console.log(`  CRECE:    ${planCounts.crece}`);
  console.log(`  DOMINA:   ${planCounts.domina}`);
  console.log(`  TOTAL:    ${subscriptions.length}`);

  // Check for any remaining old plans
  const oldPlans = subscriptions.filter(s => {
    const plan = s.plan as string;
    return plan === 'starter' || plan === 'pro';
  });
  
  if (oldPlans.length > 0) {
    console.warn(`\n⚠️  WARNING: ${oldPlans.length} subscriptions still have old plan types!`);
  } else {
    console.log('\n✅ All subscriptions migrated successfully!');
  }
}

/**
 * Main execution
 */
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');

  try {
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║     Redes Pro — Plan Migration Script                     ║');
    console.log('║     Migrating: starter/pro → emprende/crece/domina        ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    // Step 1: Migrate existing subscriptions
    await migratePlans(dryRun);

    // Step 2: Create default subscriptions for users without one
    const created = await createDefaultSubscriptions(dryRun);
    console.log(`\n✅ Created ${created} default subscriptions`);

    // Step 3: Verify migration
    if (!dryRun) {
      await verifyMigration();
    }

    console.log('\n✨ Migration script completed!\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration script failed:', error);
    process.exit(1);
  } finally {
    // Close database connection
    await db.$client.end();
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { migratePlans, createDefaultSubscriptions, verifyMigration };
