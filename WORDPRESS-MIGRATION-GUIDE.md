# WordPress Migration Guide — Redes Pro

## ⚠️ IMPORTANTE: NUEVO MANUAL COMPLETO

Este archivo ha sido reemplazado por una guía más completa en español.

**📚 Ver nuevo manual:** [`WORDPRESS-MIGRATION-MANUAL.md`](./WORDPRESS-MIGRATION-MANUAL.md)

---

## Resumen Rápido

El nuevo manual incluye:

### 📋 Contenido Completo
1. **Arquitectura Antes y Después** — Diagramas detallados
2. **3 Opciones de Migración** — Con recomendaciones
3. **Guía Paso a Paso** — 6 fases detalladas
4. **Integración de Base de Datos** — Esquema híbrido MySQL + PostgreSQL
5. **Configuración de WooCommerce** — Productos y webhooks
6. **Deployment en Producción** — Scripts y PM2
7. **Testing Post-Migración** — Checklist completo
8. **Rollback Plan** — Procedimiento de emergencia
9. **Mantenimiento** — Tareas diarias, semanales, mensuales

### ⏱️ Tiempo Estimado
- **Total:** 7 horas
- **Fases:** 6 (Preparación → Testing)

### 🎯 Opción Recomendada
**WordPress Multisite + Next.js Subdominio**
- `redespro.app` → WordPress (contenido público)
- `app.redespro.app` → Next.js (dashboard y herramientas)

---

## Enlaces Rápidos

| Tema | Archivo |
|------|---------|
| **Manual Completo** | [WORDPRESS-MIGRATION-MANUAL.md](./WORDPRESS-MIGRATION-MANUAL.md) |
| **Configuración WooCommerce** | [WOOCOMMERCE-PRODUCT-IDS.md](./WOOCOMMERCE-PRODUCT-IDS.md) |
| **Running Server** | [RUNNING-SERVER.md](./RUNNING-SERVER.md) |
| **Documentación Principal** | [AGENTS.md](./AGENTS.md) |

---

**Última Actualización:** 1 de abril de 2026  
**Versión:** 2.0 (con nuevo manual completo)

---

## Migration Strategy

### Current Architecture (Pre-Migration)
```
┌─────────────┐
│   Next.js   │
│   + Express │
│   + PostgreSQL
└─────────────┘
       │
       ▼
┌─────────────┐
│ WooCommerce │
│   (Standalone)
└─────────────┘
```

### Target Architecture (Post-Migration)
```
┌─────────────────────────────────────┐
│         WordPress                   │
│  ┌─────────────┐  ┌──────────────┐ │
│  │  WooCommerce│  │   Next.js    │ │
│  │  (Plugin)   │  │   (Embedded) │ │
│  └─────────────┘  └──────────────┘ │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────┐
│   PostgreSQL    │
│   (Shared DB)   │
└─────────────────┘
```

---

## Migration Options

### Option 1: Next.js Embedded in WordPress (Recommended)

**Best for:** Maintaining current functionality while adding WordPress CMS

#### Architecture:
- WordPress as main application
- Next.js as custom theme/plugin
- Shared database
- WooCommerce shared

#### Steps:

1. **Install WordPress Dependencies**
   ```bash
   # In WordPress
   wp plugin install wpgraphql --activate
   wp plugin install woocommerce --activate
   wp plugin install woocommerce-subscriptions --activate
   ```

2. **Configure Next.js as WordPress Theme**
   ```bash
   # Move Next.js build to WordPress
   cp -r .next /var/www/html/wp-content/themes/redespro-next/
   cp -r public/* /var/www/html/wp-content/themes/redespro-next/public/
   ```

3. **Create WordPress Plugin for Integration**
   ```php
   // wp-content/plugins/redespro-integration/redespro-integration.php
   <?php
   /**
    * Plugin Name: Redes Pro Integration
    */
   
   // Proxy API requests to Next.js
   add_action('rest_api_init', function () {
       register_rest_route('redespro/v1', '/subscription/me', array(
           'methods' => 'GET',
           'callback' => 'redespro_get_subscription',
           'permission_callback' => 'is_user_logged_in',
       ));
   });
   
   function redespro_get_subscription($request) {
       $user_id = get_current_user_id();
       // Query shared database
       global $wpdb;
       $subscription = $wpdb->get_row($wpdb->prepare(
           "SELECT * FROM {$wpdb->prefix}woo_subscriptions WHERE userId = %s",
           $user_id
       ));
       return rest_ensure_response($subscription);
   }
   ```

4. **Update Database Connection**
   ```php
   // In Next.js, use WordPress database
   // Update .env
   DATABASE_URL=mysql://user:pass@localhost/wordpress_db
   ```

---

### Option 2: Standalone Next.js + WordPress for Content

**Best for:** Keeping applications separate but integrated

#### Architecture:
- WordPress for blog/content
- Next.js for dashboard
- API integration between them
- Shared WooCommerce

#### Steps:

1. **Install WordPress on Subdomain**
   ```
   Blog: blog.redespro.app (WordPress)
   App: redespro.app (Next.js)
   ```

2. **Configure CORS in WordPress**
   ```php
   // In functions.php
   add_action('init', function() {
       add_filter('woocommerce_rest_check_permissions', function($permission, $context, $object_id, $post_type) {
           // Allow Next.js to access WooCommerce API
           return true;
       }, 10, 4);
   });
   ```

3. **Create WordPress REST API Endpoints**
   ```php
   // Custom plugin for Next.js integration
   add_action('rest_api_init', function () {
       register_rest_route('redespro/v1', '/sync-user', array(
           'methods' => 'POST',
           'callback' => 'redespro_sync_user',
       ));
   });
   
   function redespro_sync_user($request) {
       $data = $request->get_json_params();
       // Sync user between WordPress and Next.js
       $user_id = wp_create_user($data['email'], $data['password']);
       return rest_ensure_response(array('success' => true, 'user_id' => $user_id));
   }
   ```

4. **Update Next.js to Consume WordPress**
   ```typescript
   // lib/wordpress.ts
   export async function getBlogPosts() {
     const res = await fetch('https://blog.redespro.app/wp-json/wp/v2/posts');
     return res.json();
   }
   
   export async function syncUser(userData) {
     const res = await fetch('https://blog.redespro.app/wp-json/redespro/v1/sync-user', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify(userData),
     });
     return res.json();
   }
   ```

---

### Option 3: Full WordPress Migration (Long-term)

**Best for:** Complete consolidation into WordPress ecosystem

#### Architecture:
- Everything in WordPress
- React components via @wordpress/scripts
- No Next.js

#### Migration Path:

1. **Convert React Components to WordPress Blocks**
   ```bash
   npx @wordpress/create-block dashboard-widget
   ```

2. **Migrate Database Schema**
   ```sql
   -- Map Next.js tables to WordPress
   -- users → wp_users
   -- woo_subscriptions → wp_wc_subscriptions
   -- scheduled_posts → wp_posts (custom post type)
   ```

3. **Recreate Features as WordPress Plugins**
   - Dashboard → Custom admin page
   - Calendar → Custom post type + meta
   - AI Agents → Background jobs (WP-Cron)

---

## Pre-Migration Checklist

### Technical Requirements

- [ ] WordPress 5.8+ installed
- [ ] PHP 8.0+ available
- [ ] MySQL 5.7+ or PostgreSQL
- [ ] SSL certificate configured
- [ ] SSH/SFTP access
- [ ] Staging environment ready

### Application Readiness

- [ ] Build passes: `npm run build`
- [ ] All tests passing
- [ ] No TypeScript errors
- [ ] Database migrations complete
- [ ] Environment variables documented
- [ ] WooCommerce products configured (101-106)

### Data Backup

```bash
# Backup Next.js database
pg_dump -U redespro_user redespro > backup_nextjs_$(date +%Y%m%d).sql

# Backup WordPress database (if exists)
mysqldump -u wordpress_user wordpress_db > backup_wp_$(date +%Y%m%d).sql

# Backup files
tar -czf backup_files_$(date +%Y%m%d).tar.gz \
    /path/to/nextjs \
    /var/www/html/wp-content
```

---

## Migration Steps (Option 1 Recommended)

### Step 1: Prepare WordPress Installation

```bash
# Install WordPress dependencies
cd /var/www/html
wp plugin install woocommerce --activate
wp plugin install woocommerce-subscriptions --activate
wp plugin install wpgraphql --activate
wp plugin install advanced-custom-fields --activate

# Configure WooCommerce
wp wc tool run install_pages --user=admin
```

### Step 2: Migrate Database

```bash
# Export Next.js database
pg_dump -U redespro_user redespro > migration.sql

# Review and adjust for WordPress schema
# Most tables can remain as-is since WooCommerce uses standard tables

# Import if needed
psql -U wordpress_user -d wordpress_db < migration.sql
```

### Step 3: Deploy Next.js within WordPress

```bash
# Build Next.js
cd /path/to/redespro
npm run build

# Copy to WordPress theme directory
cp -r .next /var/www/html/wp-content/themes/redespro-theme/
cp -r public /var/www/html/wp-content/themes/redespro-theme/
cp -r .next/server /var/www/html/wp-content/plugins/redespro-plugin/
```

### Step 4: Configure Web Server

**Nginx Configuration:**
```nginx
server {
    listen 80;
    server_name redespro.app;
    
    # WordPress
    location / {
        try_files $uri $uri/ /index.php?$args;
    }
    
    # Next.js API routes
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
    
    # PHP processing
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.0-fpm.sock;
    }
}
```

### Step 5: Configure PM2

```bash
# Install PM2 globally
npm install -g pm2

# Start Next.js server
cd /var/www/html/wp-content/plugins/redespro-plugin
pm2 start npm --name "redespro-api" -- start

# Save PM2 configuration
pm2 save

# Setup PM2 startup
pm2 startup systemd
```

### Step 6: Test Integration

```bash
# Test WordPress
curl https://redespro.app/wp-admin/

# Test Next.js API
curl https://redespro.app/api/health

# Test WooCommerce integration
curl https://redespro.app/api/subscription/me \
  -H "Authorization: Bearer $(wp jwt issue token --user=admin)"
```

### Step 7: Configure SSL

```bash
# Install Let's Encrypt
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d redespro.app -d www.redespro.app

# Auto-renewal is configured automatically
# Test renewal
sudo certbot renew --dry-run
```

---

## Post-Migration Tasks

### 1. Update DNS

```
A Record: redespro.app → your.server.ip
A Record: www.redespro.app → your.server.ip
```

### 2. Configure Webhooks in WooCommerce

**WordPress Admin → WooCommerce → Settings → Advanced → Webhooks:**

| Event | Delivery URL |
|-------|--------------|
| order.created | `https://redespro.app/api/webhooks/woocommerce` |
| order.updated | `https://redespro.app/api/webhooks/woocommerce` |
| subscription.created | `https://redespro.app/api/webhooks/woocommerce` |

### 3. Test Complete User Flow

- [ ] User registration
- [ ] Trial activation
- [ ] Plan upgrade (WooCommerce checkout)
- [ ] Webhook processing
- [ ] Feature access by plan
- [ ] AI agent functionality
- [ ] Dashboard navigation

### 4. Monitor and Optimize

```bash
# Check PM2 status
pm2 status

# View logs
pm2 logs redespro-api

# Monitor database
watch -n 5 'psql -U wordpress_user -c "SELECT count(*) FROM wp_users;"'

# Check disk usage
df -h
du -sh /var/www/html/*
```

---

## Rollback Plan

If migration fails:

```bash
# Stop PM2
pm2 stop redespro-api

# Restore database
psql -U wordpress_user -d wordpress_db < backup_nextjs_YYYYMMDD.sql

# Restore files
tar -xzf backup_files_YYYYMMDD.tar.gz -C /

# Restart services
systemctl restart nginx
pm2 start redespro-api
```

---

## Troubleshooting

### Issue: Next.js API not responding

```bash
# Check if PM2 is running
pm2 status

# Check logs
pm2 logs redespro-api --lines 50

# Restart PM2
pm2 restart redespro-api
```

### Issue: WordPress can't connect to database

```bash
# Check wp-config.php
cat /var/www/html/wp-config.php | grep DB_

# Test connection
mysql -u wordpress_user -p -e "SHOW DATABASES;"
```

### Issue: WooCommerce webhooks not firing

1. Check webhook logs in WordPress admin
2. Verify SSL certificate is valid
3. Check firewall rules
4. Test webhook manually:
   ```bash
   curl -X POST https://redespro.app/api/webhooks/woocommerce \
     -H "Content-Type: application/json" \
     -d '{"test": true}'
   ```

---

## Timeline Estimate

| Phase | Duration |
|-------|----------|
| Preparation | 1-2 days |
| WordPress Setup | 1 day |
| Database Migration | 1 day |
| Integration | 2-3 days |
| Testing | 2 days |
| **Total** | **7-9 days** |

---

## Support Resources

- [WordPress Codex](https://codex.wordpress.org/)
- [WooCommerce Documentation](https://woocommerce.com/documentation/)
- [Next.js Documentation](https://nextjs.org/docs)
- [WPGraphQL Documentation](https://www.wpgraphql.com/docs/)

---

**Last Updated:** April 1, 2026  
**Version:** 1.0  
**Recommended Option:** Option 1 (Next.js Embedded in WordPress)
