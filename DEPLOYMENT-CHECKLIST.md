# WordPress Deployment Checklist — Redes Pro

## Pre-Deployment Preparation

### 1. Verify Application Readiness

```bash
# Build should pass without errors
npm run build

# TypeScript should have no errors
npx tsc --noEmit

# All tests should pass
npm test
```

**Expected Output:**
```
✅ Build completed successfully
✅ 0 TypeScript errors
✅ All tests passing
```

---

### 2. Prepare WordPress Environment

**Server Requirements:**
- [ ] WordPress 5.8+ installed
- [ ] PHP 8.0+ available
- [ ] MySQL 5.7+ or PostgreSQL
- [ ] SSL certificate (Let's Encrypt)
- [ ] SSH access to server

**WordPress Plugins to Install:**
- [ ] WooCommerce
- [ ] WooCommerce Subscriptions
- [ ] WPGraphQL (optional, for headless)
- [ ] Advanced Custom Fields (optional)
- [ ] JWT Authentication (for user sync)

---

### 3. Backup Everything

```bash
# Backup Next.js database
pg_dump -U redespro_user redespro > backup_db_$(date +%Y%m%d_%H%M%S).sql

# Backup application files
tar -czf backup_app_$(date +%Y%m%d_%H%M%S).tar.gz \
    /path/to/redespro \
    --exclude=node_modules \
    --exclude=.next

# Backup WordPress (if exists)
mysqldump -u wp_user wp_database > backup_wp_$(date +%Y%m%d_%H%M%S).sql
tar -czf backup_wp_files_$(date +%Y%m%d_%H%M%S).tar.gz /var/www/html
```

---

## Deployment Steps

### Step 1: Build Application

```bash
cd /path/to/redespro

# Install production dependencies
npm install --production

# Create production build
npm run build

# Verify build
ls -la .next/
```

---

### Step 2: Setup WordPress Integration

**Option A: Standalone Next.js + WordPress**

```bash
# WordPress on subdomain
# blog.redespro.app → WordPress
# redespro.app → Next.js

# In WordPress, install required plugins
wp plugin install woocommerce --activate
wp plugin install woocommerce-subscriptions --activate
```

**Option B: Next.js Embedded in WordPress**

```bash
# Copy Next.js to WordPress theme
cp -r .next /var/www/html/wp-content/themes/redespro/
cp -r public /var/www/html/wp-content/themes/redespro/

# Create WordPress plugin for integration
mkdir -p /var/www/html/wp-content/plugins/redespro-integration
# Add plugin files (see WORDPRESS-MIGRATION-GUIDE.md)
```

---

### Step 3: Configure Web Server

**Nginx Configuration:**

```nginx
server {
    listen 80;
    server_name redespro.app www.redespro.app;

    # Next.js application
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WordPress (if on same server)
    location /wp {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # PHP processing (for WordPress)
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.0-fpm.sock;
    }

    # Static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
}
```

**Apache Configuration:**

```apache
<VirtualHost *:80>
    ServerName redespro.app
    ServerName www.redespro.app

    # Next.js
    ProxyPreserveHost On
    ProxyPass / http://localhost:5000/
    ProxyPassReverse / http://localhost:5000/

    # WordPress (if on same server)
    ProxyPass /wp http://localhost:8080/wp
    ProxyPassReverse /wp http://localhost:8080/wp

    # PHP for WordPress
    <FilesMatch \.php$>
        SetHandler "proxy:fcgi://127.0.0.1:9000"
    </FilesMatch>
</VirtualHost>
```

---

### Step 4: Configure PM2

```bash
# Install PM2 globally
npm install -g pm2

# Navigate to application
cd /path/to/redespro

# Start application with PM2
pm2 start npm --name "redespro" -- start

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup systemd

# Verify PM2 is running
pm2 status

# View logs
pm2 logs redespro
```

**PM2 Ecosystem Configuration (Optional):**

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'redespro',
    script: 'npm',
    args: 'start',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000,
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
  }],
};
```

---

### Step 5: Configure SSL

```bash
# Install Certbot
sudo apt update
sudo apt install certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d redespro.app -d www.redespro.app

# Verify auto-renewal
sudo certbot renew --dry-run

# Check certificate expiration
sudo certbot certificates
```

**Update Nginx for HTTPS:**

```nginx
server {
    listen 443 ssl http2;
    server_name redespro.app www.redespro.app;

    ssl_certificate /etc/letsencrypt/live/redespro.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/redespro.app/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # ... rest of configuration
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name redespro.app www.redespro.app;
    return 301 https://$server_name$request_uri;
}
```

---

### Step 6: Configure Environment Variables

**Production .env:**

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/redespro

# Session & Security
SESSION_SECRET=<generate: openssl rand -hex 32>
TOKEN_ENCRYPTION_KEY=<generate: openssl rand -hex 32>

# Meta API
META_APP_ID=your_production_app_id
META_APP_SECRET=your_production_app_secret

# OpenAI
OPENAI_API_KEY=sk-prod-your_production_key

# WooCommerce
WC_STORE_URL=https://redespro.app
WC_CONSUMER_KEY=ck_production_key
WC_CONSUMER_SECRET=cs_production_secret
WC_WEBHOOK_SECRET=whsec_production_secret
NEXT_PUBLIC_WC_STORE_URL=https://redespro.app

# Email (Resend)
RESEND_API_KEY=re_production_key
EMAIL_FROM=Redes Pro <noreply@redespro.app>

# Production
PORT=5000
NODE_ENV=production
PUBLIC_DOMAIN=https://redespro.app
```

**Set Secure Permissions:**

```bash
# Set .env permissions
chmod 600 /path/to/redespro/.env
chown root:root /path/to/redespro/.env

# Set application permissions
chown -R www-data:www-data /path/to/redespro
find /path/to/redespro -type d -exec chmod 755 {} \;
find /path/to/redespro -type f -exec chmod 644 {} \;
```

---

### Step 7: Configure WooCommerce

**In WordPress Admin:**

1. **Install Plugins:**
   ```
   WooCommerce → Install & Activate
   WooCommerce Subscriptions → Install & Activate
   ```

2. **Configure Products:**
   ```
   Products → Add New
   - Product ID: 101 (Emprende Monthly) - $25
   - Product ID: 102 (Emprende Annual) - $250
   - Product ID: 103 (Crece Monthly) - $50
   - Product ID: 104 (Crece Annual) - $500
   - Product ID: 105 (Domina Monthly) - $100
   - Product ID: 106 (Domina Annual) - $1000
   ```

3. **Configure Webhooks:**
   ```
   WooCommerce → Settings → Advanced → Webhooks
   Add New:
   - Name: Redes Pro Integration
   - Status: Active
   - Topic: Order Created
   - Delivery URL: https://redespro.app/api/webhooks/woocommerce
   - Secret: whsec_production_secret
   ```

4. **Configure Emails:**
   ```
   WooCommerce → Settings → Emails
   - From Name: Redes Pro
   - From Address: noreply@redespro.app
   ```

---

## Post-Deployment Verification

### Checklist

- [ ] **Application Health**
  - [ ] `curl https://redespro.app/api/health` returns 200
  - [ ] PM2 process is running
  - [ ] No errors in PM2 logs

- [ ] **Database**
  - [ ] Connection successful
  - [ ] All tables exist
  - [ ] Seed data loaded

- [ ] **WooCommerce Integration**
  - [ ] Products visible in admin
  - [ ] Webhooks configured
  - [ ] Test webhook delivery

- [ ] **User Flow**
  - [ ] Registration works
  - [ ] Trial activates
  - [ ] Upgrade to paid plan
  - [ ] Webhook processes payment
  - [ ] Features unlock by plan

- [ ] **Security**
  - [ ] HTTPS enforced
  - [ ] SSL valid
  - [ ] Security headers present
  - [ ] .env not accessible via web

- [ ] **Performance**
  - [ ] Page load < 3s
  - [ ] API response < 500ms
  - [ ] No memory leaks (PM2 monitor)

---

## Testing Commands

```bash
# Test homepage
curl -I https://redespro.app

# Test API health
curl https://redespro.app/api/health

# Test authentication
curl -X POST https://redespro.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@redespro.com","password":"Test1234!"}'

# Test webhook (simulate WooCommerce)
curl -X POST https://redespro.app/api/webhooks/woocommerce \
  -H "Content-Type: application/json" \
  -H "X-WC-Webhook-Signature: test" \
  -d '{"action":"created","id":123}'

# Check SSL
openssl s_client -connect redespro.app:443 -servername redespro.app
```

---

## Monitoring Setup

### PM2 Monitoring

```bash
# View status
pm2 status

# View logs
pm2 logs redespro --lines 100

# Monitor resources
pm2 monit

# Restart if needed
pm2 restart redespro

# Stop application
pm2 stop redespro
```

### Database Monitoring

```bash
# Check connections
psql -U redespro_user -c "SELECT count(*) FROM pg_stat_activity;"

# Check table sizes
psql -U redespro_user -c "
  SELECT 
    relname AS table_name,
    pg_size_pretty(pg_total_relation_size(relid)) AS total_size
  FROM pg_catalog.pg_statio_user_tables
  ORDER BY pg_total_relation_size(relid) DESC;
"
```

### Log Rotation

```bash
# Install logrotate
sudo apt install logrotate

# Configure for PM2
cat > /etc/logrotate.d/pm2 << EOF
/var/log/pm2/*.log {
    daily
    rotate 7
    missingok
    notifempty
    compress
    delaycompress
    copytruncate
}
EOF
```

---

## Rollback Procedure

If deployment fails:

```bash
# 1. Stop PM2
pm2 stop redespro

# 2. Restore database
psql -U redespro_user -d redespro < backup_db_YYYYMMDD.sql

# 3. Restore files
cd /path/to/redespro
tar -xzf backup_app_YYYYMMDD.tar.gz --strip-components=1

# 4. Restore previous build
npm run build

# 5. Restart application
pm2 start redespro

# 6. Verify
pm2 status
curl https://redespro.app/api/health
```

---

## Support Contacts

**During Deployment:**
- Technical Lead: [Contact]
- DevOps: [Contact]
- Database Admin: [Contact]

**Post-Deployment:**
- Monitor logs for 48 hours
- Be ready to rollback if needed
- Have support team on standby

---

## Success Criteria

Deployment is successful when:

- ✅ Application loads without errors
- ✅ All tests pass in production
- ✅ SSL certificate valid
- ✅ WooCommerce integration working
- ✅ User registration flow complete
- ✅ Payment processing functional
- ✅ Monitoring active
- ✅ Backup strategy in place

---

**Estimated Deployment Time:** 4-6 hours  
**Recommended Deployment Window:** Tuesday-Thursday, 10 AM - 2 PM  
**Rollback Time:** 30 minutes

---

**Last Updated:** April 1, 2026  
**Version:** 1.0  
**Status:** Ready for Production Deployment
