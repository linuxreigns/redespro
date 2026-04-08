# Migration Guide — Plan Structure Update

## Overview

This guide covers the migration from the old plan structure (`starter`/`pro`) to the new structure (`emprende`/`crece`/`domina`).

---

## Pre-Migration Checklist

- [ ] Backup database
- [ ] Test migration script in staging environment
- [ ] Verify all users have valid email addresses
- [ ] Ensure WooCommerce products 101-106 are configured
- [ ] Notify users of upcoming changes (optional)

---

## Migration Steps

### Step 1: Database Backup

**IMPORTANT:** Always backup before running migrations!

```bash
# PostgreSQL backup
pg_dump -U redespro_user -h localhost redespro > backup_$(date +%Y%m%d_%H%M%S).sql

# Verify backup
pg_restore --list backup_YYYYMMDD_HHMMSS.sql
```

### Step 2: Dry Run

Run the migration script in dry-run mode first to see what changes would be made:

```bash
cd /home/bob/proyectos/RedesPro/RedesPRO
npx tsx scripts/migrate-users-to-plans.ts --dry-run
```

**Expected output:**
```
╔═══════════════════════════════════════════════════════════╗
║     Redes Pro — Plan Migration Script                     ║
║     Migrating: starter/pro → emprende/crece/domina        ║
╚═══════════════════════════════════════════════════════════╝

🚀 Starting plan migration...
⚠️  DRY RUN MODE - No changes will be made

📊 Total users found: 50
📊 Total subscriptions found: 35

🔄 Migrating subscription abc123: starter → emprende
   [DRY RUN] Would update plan to 'emprende'

🔄 Migrating subscription def456: pro → crece
   [DRY RUN] Would update plan to 'crece'

============================================================
📊 MIGRATION SUMMARY
============================================================
Total users:              50
Total subscriptions:      35
Migrated:                 35
Skipped:                  0
Errors:                   0
============================================================

⚠️  This was a DRY RUN. No changes were made.
Run without --dry-run to apply changes.
```

### Step 3: Run Migration

Once you've verified the dry run output is correct:

```bash
npx tsx scripts/migrate-users-to-plans.ts
```

### Step 4: Verify Migration

The script automatically verifies the migration. You should see:

```
🔍 Verifying migration integrity...

📊 Plan distribution:
  EMPRENDE: 20
  CRECE:    10
  DOMINA:   5
  TOTAL:    35

✅ All subscriptions migrated successfully!

✨ Migration script completed!
```

### Step 5: Manual Verification (Optional)

```sql
-- Check plan distribution
SELECT 
  plan,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM woo_subscriptions
GROUP BY plan
ORDER BY count DESC;

-- Check for any remaining old plans
SELECT * FROM woo_subscriptions 
WHERE plan IN ('starter', 'pro');

-- Should return 0 rows
```

---

## Migration Script Features

### What It Does:

1. **Migrates existing subscriptions:**
   - `starter` → `emprende`
   - `pro` → `crece`

2. **Creates default subscriptions:**
   - For users without any subscription
   - Defaults to `emprende` plan
   - 30-day trial period

3. **Adds metadata:**
   - `migratedFrom`: Original plan name
   - `migratedAt`: Timestamp of migration
   - `migratedBy`: 'script'

4. **Verifies integrity:**
   - Checks all subscriptions have valid plan types
   - Reports plan distribution
   - Warns about any unmigrated subscriptions

### What It Doesn't Do:

- ❌ Doesn't delete any data
- ❌ Doesn't modify user accounts
- ❌ Doesn't change billing cycles
- ❌ Doesn't update WooCommerce (manual step)

---

## Post-Migration Tasks

### 1. Update WooCommerce (If Needed)

If you have existing subscriptions in WooCommerce, you may need to update them:

```sql
-- Export current state for reference
SELECT 
  s.id,
  u.email,
  s.plan,
  s.interval,
  s.status,
  s.created_at
FROM woo_subscriptions s
JOIN users u ON s.userId = u.id
ORDER BY s.created_at DESC;
```

### 2. Test User Access

Verify users can access their features:

```bash
# Test login with a user account
# Navigate to /dashboard
# Check sidebar shows correct plan badge
# Verify feature gating works
```

### 3. Update Documentation

- [ ] Update pricing page if needed
- [ ] Update terms of service
- [ ] Update FAQ
- [ ] Update customer support scripts

---

## Rollback Plan (If Needed)

If you need to rollback:

```sql
-- Rollback emprende to starter
UPDATE woo_subscriptions 
SET plan = 'starter',
    metadata = metadata - 'migratedFrom' - 'migratedAt' - 'migratedBy'
WHERE plan = 'emprende'
  AND metadata->>'migratedBy' = 'script';

-- Rollback crece to pro
UPDATE woo_subscriptions 
SET plan = 'pro',
    metadata = metadata - 'migratedFrom' - 'migratedAt' - 'migratedBy'
WHERE plan = 'crece'
  AND metadata->>'migratedBy' = 'script';
```

**Note:** This only rolls back the database. WooCommerce subscriptions would need manual adjustment.

---

## Troubleshooting

### Error: "Cannot find module 'drizzle-orm'"

```bash
npm install drizzle-orm
```

### Error: "Database connection failed"

Check your `.env` file:
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/redespro
```

### Script hangs indefinitely

The script may be waiting for database connection. Check:
- PostgreSQL is running
- Database credentials are correct
- Network connectivity to database

### Users report wrong plan after migration

1. Check the migration logs
2. Verify the user's subscription in database:
   ```sql
   SELECT * FROM woo_subscriptions WHERE userId = 'user-id-here';
   ```
3. Manually update if needed:
   ```sql
   UPDATE woo_subscriptions 
   SET plan = 'crece' 
   WHERE id = 'subscription-id';
   ```

---

## Migration Timeline

| Phase | Duration | Description |
|-------|----------|-------------|
| **Preparation** | 1-2 days | Backup, test in staging |
| **Dry Run** | 1 hour | Verify script output |
| **Production Migration** | 5-10 minutes | Run script |
| **Verification** | 1-2 hours | Test and monitor |
| **Post-Migration** | 1-2 days | Monitor for issues |

---

## Support

If you encounter issues during migration:

1. Check the script output for error messages
2. Review database logs
3. Check application logs: `tail -f /tmp/server.log`
4. Refer to `FASE-9-COMPLETION-REPORT.md` for architecture details

---

## Additional Scripts

### Check Users Without Subscriptions

```sql
SELECT 
  u.id,
  u.email,
  u.created_at
FROM users u
LEFT JOIN woo_subscriptions s ON u.id = s.userId
WHERE s.id IS NULL;
```

### Update Single User's Plan

```sql
UPDATE woo_subscriptions 
SET plan = 'domina',
    updatedAt = NOW()
WHERE userId = 'user-id-here';
```

### Export Migration Report

```sql
COPY (
  SELECT 
    u.email,
    s.plan,
    s.interval,
    s.status,
    s.created_at
  FROM woo_subscriptions s
  JOIN users u ON s.userId = u.id
  ORDER BY s.created_at DESC
) TO '/tmp/migration_report.csv' WITH CSV HEADER;
```

---

**Last Updated:** April 1, 2026  
**Version:** 1.0  
**Status:** ✅ Ready for Production
