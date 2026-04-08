# Redes Pro — Quick Reference Card

**Last Updated:** April 8, 2026  
**Status:** ✅ Development Mode Operational  
**Server:** Running on `http://localhost:5000`  
**Domain:** `redespro.app`

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Sync database
npm run db:push

# Start development server
npm run dev

# Build for production (⚠️ pending fix)
npm run build
```

Server runs on: `http://localhost:5000`

### Server Management

```bash
# Start server
npm run dev

# Check if running
ps aux | grep tsx | grep -v grep

# Check port
ss -tlnp | grep 5000

# Stop server
pkill -9 -f "tsx server/index"

# View logs
tail -f /tmp/server.log
```

**See:** `RUNNING-SERVER.md` for complete server operations guide.

---

## 📦 WordPress Migration

**This app is designed to be migrated to WordPress when production-ready.**

See: `WORDPRESS-MIGRATION-GUIDE.md` for complete migration instructions.

### Recommended Migration Path:
1. Keep Next.js standalone for dashboard
2. Use WordPress for blog/content
3. Share WooCommerce between both
4. Migrate database when ready

### Pre-Migration Checklist:
- [ ] Build passes: `npm run build` (⚠️ pending fix)
- [ ] All tests passing
- [ ] WooCommerce products configured (101-106)
- [ ] Database backed up
- [ ] Staging environment ready

---

## 📦 Planes y Productos WooCommerce

| Plan | Mensual | Anual | Precio Mensual |
|------|---------|-------|----------------|
| **EMPRENDE** | ID: 101 | ID: 102 | $25 |
| **CRECE** ⭐ | ID: 103 | ID: 104 | $50 |
| **DOMINA** | ID: 105 | ID: 106 | $100 |

---

## 🔑 Environment Variables (.env)

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/redespro

# Session & Security
SESSION_SECRET=<openssl rand -hex 32>
TOKEN_ENCRYPTION_KEY=<openssl rand -hex 32>

# Meta API
META_APP_ID=your_app_id
META_APP_SECRET=your_app_secret
PUBLIC_DOMAIN=https://redespro.app

# OpenAI
OPENAI_API_KEY=sk-your_key

# WooCommerce
WC_STORE_URL=https://redespro.app
WC_CONSUMER_KEY=ck_your_key
WC_CONSUMER_SECRET=cs_your_secret
WC_WEBHOOK_SECRET=whsec_your_secret
NEXT_PUBLIC_WC_STORE_URL=https://redespro.app

# WordPress Media fallback (upload público automático)
WP_MEDIA_BASE_URL=https://redespro.app
WP_MEDIA_USERNAME=media@redespro.app
WP_MEDIA_PASSWORD=<wordpress_application_password>

# Email (Resend)
RESEND_API_KEY=re_your_key
EMAIL_FROM=Redes Pro <noreply@redespro.app>

# Server
PORT=5000
NODE_ENV=development
```

### Generate Secrets

```bash
SESSION_SECRET=$(openssl rand -hex 32)
TOKEN_ENCRYPTION_KEY=$(openssl rand -hex 32)
WC_WEBHOOK_SECRET="whsec_$(openssl rand -hex 32)"
```

---

## 🌐 Domain Migration

**Old:** `redespro.linuxreigns.com`  
**New:** `redespro.app` ✅

Updated in:
- `next.config.mjs`
- `components/trial-expired-modal.tsx`
- `server/services/notificationService.ts`
- `README.md`
- All documentation

---

## 📊 API Endpoints

### Upload (UX “subir y ya”)
```
POST /api/upload                    # Subida principal de media
POST /api/media-library/upload      # Subida desde biblioteca
```
Notas:
- El backend convierte la subida a URL pública para Meta automáticamente.
- Orden de almacenamiento: Object Storage -> WordPress Media API -> local fallback.

### Subscriptions
```
GET  /api/subscription/me          # Current subscription
GET  /api/subscription/usage       # Monthly usage
GET  /api/subscription/limits      # Plan limits
GET  /api/subscription/plans       # Available plans
GET  /api/billing/subscription     # Subscription + trial info
GET  /api/billing/upgrade-url      # WooCommerce checkout URL
POST /api/billing/cancel           # Cancel subscription
GET  /api/billing/usage            # Usage statistics
```

### AI Agents (AaaS)
```
# Strategist
POST /api/agents/strategist/generate
GET  /api/agents/strategy/current
POST /api/agents/strategy/:id/activate

# Content Planner
POST /api/agents/content-planner/generate
POST /api/agents/content-planner/fill-empty-days

# Performance Analyst
POST /api/agents/performance/analyze
GET  /api/agents/performance/insights

# Optimizer
POST /api/agents/optimizer/analyze
POST /api/agents/optimizer/apply
```

### Health Check
```
GET /api/health                    # Server health check
```

---

## 🗄️ Database Tables

**Total:** 18 tables

### Core Tables
```sql
users                          -- User accounts
sessions                       -- Express sessions
subscriptions                  -- SaaS subscriptions
plan_limits                    -- Plan features (seed data)
```

### Business & Strategy
```sql
business_profiles              -- Business context
content_strategies             -- Content strategies
agent_learnings                -- AI agent learnings
```

### Social & Content
```sql
social_connections             -- Instagram/Facebook connections
scheduled_posts                -- Scheduled posts
user_media                     -- Media library
media_collections              -- Media collections
```

### Analytics
```sql
instagram_metrics_history      -- Instagram metrics
facebook_metrics_history       -- Facebook metrics
usage_tracking                 -- Usage tracking
```

### Notifications
```sql
user_notifications             -- User notifications
notification_preferences       -- Notification settings
webhook_events                 -- Webhook events (idempotency)
```

### subscriptions Schema
```sql
- id (UUID)
- userId (FK → users)
- plan (emprende|crece|domina)
- status (active|cancelled|expired|past_due)
- billingCycle (monthly|annual)
- usage (JSON)
- currentPeriodStart, currentPeriodEnd
- wooSubscriptionId, wooProductId
- createdAt, updatedAt
```

### plan_limits Schema
```sql
- plan (emprende|crece|domina)
- maxBrands, maxUsers, maxSocialAccounts
- maxPostsPerMonth, aiCaptionsPerMonth, aiImagesPerMonth
- features (JSON)
- pricing (JSON)
- display_name, description, badge
```

---

## 🔧 Feature Gating

### In Components
```tsx
import { FeatureGate } from '@/components/feature-gate';
import { usePlanFeatures } from '@/hooks/use-plan-features';

// Method 1: FeatureGate component
<FeatureGate feature="advancedReports">
  <AdvancedReportsDashboard />
</FeatureGate>

// Method 2: Hook
const { canAccess, canUseWithLimit } = usePlanFeatures();

if (!canAccess('multiBrand')) {
  return <UpgradePrompt feature="multiBrand" />;
}

const postsUsage = canUseWithLimit('maxPostsPerMonth');
// { allowed: boolean, current: number, limit: number|null, percentage: number }
```

### Available Features
```typescript
// Multi-tenancy
canAccess('multiBrand')
canAccess('multiUser')
canAccess('multiAccount')

// IA
canAccess('aiCaptions')
canAccess('aiImages')
canAccess('aiAssistant')
canAccess('aiImageAnalysis')

// Analytics
canAccess('advancedReports')
canAccess('whiteLabelReports')
canAccess('benchmark')

// Integrations
canAccess('apiAccess')
canAccess('webhooks')
```

### Available Limits
```typescript
canUseWithLimit('maxPostsPerMonth')
canUseWithLimit('aiCaptionsPerMonth')
canUseWithLimit('aiImagesPerMonth')
canUseWithLimit('maxBrands')
canUseWithLimit('maxUsers')
```

---

## 🧪 Testing Commands

```bash
# Type check
npx tsc --noEmit

# Check database connection
PGPASSWORD='pass' psql -h localhost -U user -d redespro -c "SELECT 1"

# View plan limits
PGPASSWORD='pass' psql -h localhost -U user -d redespro -c "SELECT plan, display_name, max_brands, max_users FROM plan_limits;"

# View recent subscriptions
PGPASSWORD='pass' psql -h localhost -U user -d redespro -c "SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 5;"

# Kill server
pkill -9 -f "tsx server/index"

# View logs
tail -f /tmp/server.log

# Check server health
curl http://localhost:5000/api/health
```

---

## 🐛 Troubleshooting

### Server won't start
1. Check `.env` file exists
2. Verify database connection: `psql -h localhost -U user -d redespro`
3. Check logs: `tail -50 /tmp/server.log`
4. Kill stale processes: `pkill -9 -f tsx`

### Webhook not working
1. Check `WC_WEBHOOK_SECRET` matches in `.env` and WooCommerce
2. Verify webhook URL: `https://redespro.app/api/webhooks/woocommerce`
3. Check logs for "No subscription product found"

### Plan not updating after purchase
1. Check webhook logs
2. Verify product ID matches `PLAN_MAP`
3. Query database: `SELECT * FROM subscriptions ORDER BY created_at DESC;`

### Feature gating not working
1. Ensure `usePlanFeatures()` hook is imported
2. Check `PLAN_CONFIGS` has the feature defined
3. Check browser console for errors

### Production build fails
**Issue:** `/_global-error` page error  
**Workaround:** Use development mode (`npm run dev`)  
**Fix Needed:** Update `app/global-error.tsx`

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `shared/models/auth.ts` | PLAN_MAP (product IDs 101-106) |
| `shared/models/subscription.ts` | Subscription schema |
| `lib/plan-config.ts` | Plan features & limits |
| `hooks/use-plan-features.ts` | Frontend feature checks |
| `components/feature-gate.tsx` | Feature gating component |
| `components/upgrade-prompt.tsx` | Upgrade prompts |
| `components/usage-meter.tsx` | Usage tracking UI |
| `server/middleware/subscription-limits.ts` | Backend limit validation |
| `server/woocommerce/webhookHandler.ts` | Webhook processing |
| `server/routes/billing.ts` | Billing endpoints |
| `server/routes/subscription.ts` | Subscription endpoints |
| `app/billing/page.tsx` | Billing & upgrade UI |
| `RUNNING-SERVER.md` | Server operations guide |

---

## 🔗 Documentation

### Core Documentation
- `AGENTS.md` — Complete project documentation (updated Apr 1, 2026)
- `AaaS-README.md` — AaaS agents guide
- `FASE-9-COMPLETION-REPORT.md` — FASE 9 implementation report
- `FASE-9-STATUS.md` — Current status
- `CURRENT-STATUS.md` — System overview

### Guides
- `RUNNING-SERVER.md` — Server operations guide ⭐ NEW
- `WOOCOMMERCE-PRODUCT-IDS.md` — WooCommerce setup
- `WORDPRESS-MIGRATION-GUIDE.md` — WordPress migration
- `scripts/MIGRATION-GUIDE.md` — User migration

### Templates
- `.env.template` — Environment variables template
- `migrations/faSE-9-subscription-plans.sql` — Database migration

---

## 📊 System Metrics

| Category | Count | Status |
|----------|-------|--------|
| **Database Tables** | 18 | ✅ |
| **API Endpoints** | 40+ | ✅ |
| **React Pages** | 16 | ✅ |
| **Custom Hooks** | 12 | ✅ |
| **React Components** | 50+ | ✅ |
| **AaaS Agents** | 4 | ✅ |
| **SaaS Plans** | 3 | ✅ |

---

**Version:** 1.1  
**Status:** ✅ Development Mode Operational  
**Next Milestone:** Production Build Fix
