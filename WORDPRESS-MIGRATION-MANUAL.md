# 📘 Redes Pro — Manual de Migración a WordPress

**Versión:** 1.0  
**Fecha:** 1 de abril de 2026  
**Estado:** Lista para producción  
**Tiempo Estimado de Migración:** 4-6 horas

---

## 📋 TABLA DE CONTENIDOS

1. [Resumen Ejecutivo](#resumen-ejecutivo)
2. [Arquitectura Antes y Después](#arquitectura-antes-y-después)
3. [Prerrequisitos](#prerrequisitos)
4. [Opciones de Migración](#opciones-de-migración)
5. [Migración Paso a Paso (Opción Recomendada)](#migración-paso-a-paso)
6. [Integración de Base de Datos](#integración-de-base-de-datos)
7. [Migración de Usuarios](#migración-de-usuarios)
8. [Configuración de WooCommerce](#configuración-de-woocommerce)
9. [Deployment en Producción](#deployment-en-producción)
10. [Testing Post-Migración](#testing-post-migración)
11. [Rollback Plan](#rollback-plan)
12. [Mantenimiento Post-Migración](#mantenimiento-post-migración)

---

## 📝 RESUMEN EJECUTIVO

### Objetivo
Migrar Redes Pro desde una aplicación Next.js + Express independiente a una integración con WordPress + WooCommerce, manteniendo toda la funcionalidad actual y aprovechando las capacidades de CMS de WordPress.

### ¿Por Qué Migrar?
| Ventaja | Impacto |
|---------|---------|
| **Gestión de Contenido** | Blog, landing pages, recursos sin tocar código |
| **SEO Mejorado** | Plugins Yoast, RankMath integrados |
| **Multi-sitio** | Fácil escalado a múltiples instancias |
| **Ecosistema WordPress** | 58,000+ plugins disponibles |
| **Clientes No Técnicos** | Panel familiar para usuarios finales |

### Lo Que NO Cambia
- ✅ Base de datos PostgreSQL (se mantiene)
- ✅ Agentes AaaS de IA (se mantienen)
- ✅ Integración con Meta API (se mantiene)
- ✅ Sistema de suscripciones (se mantiene)
- ✅ Dashboard y calendario (se mantienen)

---

## 🏗️ ARQUITECTURA ANTES Y DESPUÉS

### Antes (Actual)
```
┌──────────────────────────────────────┐
│         Next.js 16 + Express         │
│         (Puerto 5000)                │
│                                      │
│  ┌────────────┐  ┌────────────────┐ │
│  │  Frontend  │  │   Backend API  │ │
│  │   (React)  │  │   (Express)    │ │
│  └────────────┘  └────────────────┘ │
│            │              │          │
│            └──────┬───────┘          │
└───────────────────┼──────────────────┘
                    │
         ┌──────────▼──────────┐
         │   PostgreSQL        │
         │   (redespro)        │
         └──────────┬──────────┘
                    │
         ┌──────────▼──────────┐
         │   WooCommerce       │
         │   (Separado)        │
         └─────────────────────┘
```

### Después (Post-Migración)
```
┌──────────────────────────────────────────────┐
│              WordPress 6.x                   │
│         (WordPress como aplicación principal)│
│                                              │
│  ┌────────────────┐    ┌──────────────────┐ │
│  │  WooCommerce   │    │  WPGraphQL       │ │
│  │  (Suscripciones)│   │  (API REST)      │ │
│  └────────────────┘    └──────────────────┘ │
│              │                  │            │
│              └────────┬─────────┘            │
└───────────────────────┼──────────────────────┘
                        │
         ┌──────────────▼──────────────┐
         │   Next.js (Embedido)        │
         │   /app/* → WordPress        │
         │   /dashboard/* → Next.js    │
         │   /calendario/* → Next.js   │
         └──────────────┬──────────────┘
                        │
         ┌──────────────▼──────────────┐
         │   PostgreSQL (Compartida)   │
         │   - Tablas WP (wp_*)        │
         │   - Tablas Redes Pro        │
         └─────────────────────────────┘
```

---

## ✅ PRERREQUISITOS

### Servidor
- [ ] WordPress 6.x instalado
- [ ] PHP 8.1+ 
- [ ] MySQL 8.0+ o MariaDB 10.6+ (para WordPress)
- [ ] PostgreSQL 14+ (para Redes Pro - se mantiene)
- [ ] Node.js 22+ (para Next.js)
- [ ] Nginx o Apache configurado
- [ ] SSL/TLS certificado

### Plugins de WordPress Requeridos
- [ ] WooCommerce (gratis)
- [ ] WooCommerce Subscriptions (pago, ~$199/año)
- [ ] WPGraphQL (gratis)
- [ ] WPGraphQL for WooCommerce (gratis)
- [ ] Advanced Custom Fields Pro (pago, ~$49/año)
- [ ] Yoast SEO (gratis o pago)

### Credenciales Necesarias
- [ ] Acceso SSH al servidor
- [ ] Acceso a phpMyAdmin o MySQL CLI
- [ ] Acceso a PostgreSQL
- [ ] Admin de WordPress
- [ ] WooCommerce API keys

### Backup (¡CRÍTICO!)
```bash
# Backup de WordPress
wp db export wordpress-backup-$(date +%Y%m%d).sql
tar -czf wp-content-backup-$(date +%Y%m%d).tar.gz wp-content/

# Backup de PostgreSQL
pg_dump -U redespro_user redespro > postgres-backup-$(date +%Y%m%d).sql

# Verificar backups
ls -lh *backup*$(date +%Y%m%d)*
```

---

## 🎯 OPCIONES DE MIGRACIÓN

### Opción 1: WordPress Multisite + Next.js Subdominio ⭐ RECOMENDADA

**Descripción:** WordPress como sitio principal, Next.js en subdominio

**Estructura:**
- `redespro.app` → WordPress (landing, blog, pricing, docs)
- `app.redespro.app` → Next.js (dashboard, calendario, herramientas)
- `redespro.app/woocommerce` → Tienda integrada

**Ventajas:**
- ✅ Separación clara de responsabilidades
- ✅ Cada tecnología hace lo que mejor hace
- ✅ Fácil mantenimiento
- ✅ SEO óptimo para contenido
- ✅ Performance óptimo para dashboard

**Desventajas:**
- ⚠️ Requiere configuración de subdominio
- ⚠️ Cookies compartidas más complejas

**Tiempo:** 4-6 horas

---

### Opción 2: Next.js como Tema de WordPress

**Descripción:** Next.js compilado como tema personalizado de WordPress

**Estructura:**
- Todo en `redespro.app`
- WordPress maneja rutas públicas
- Next.js maneja rutas de aplicación

**Ventajas:**
- ✅ Un solo dominio
- ✅ Integración más estrecha

**Desventajas:**
- ⚠️ Complejidad técnica alta
- ⚠️ Build process más complicado
- ⚠️ Debugging más difícil

**Tiempo:** 8-12 horas

---

### Opción 3: WordPress Headless + Next.js Frontend

**Descripción:** WordPress solo como backend CMS, Next.js como frontend completo

**Estructura:**
- WordPress: Solo admin y API
- Next.js: Todo el frontend + WordPress content via GraphQL

**Ventajas:**
- ✅ Máxima performance
- ✅ Máxima flexibilidad

**Desventajas:**
- ⚠️ Requiere más desarrollo
- ⚠️ SEO más complejo de implementar

**Tiempo:** 12-20 horas

---

## 🚀 MIGRACIÓN PASO A PASO (Opción 1 Recomendada)

### FASE 1: Preparación (1 hora)

#### Paso 1.1: Configurar Servidor WordPress

```bash
# Conectar al servidor
ssh user@tu-servidor.com

# Navegar a directorio web
cd /var/www/

# Crear directorio para WordPress
mkdir wordpress
cd wordpress

# Descargar WordPress
wget https://es.wordpress.org/latest-es_ES.tar.gz
tar -xzf latest-es_ES.tar.gz
rm latest-es_ES.tar.gz

# Configurar permisos
chown -R www-data:www-data /var/www/wordpress
chmod -R 755 /var/www/wordpress
```

#### Paso 1.2: Crear Base de Datos MySQL para WordPress

```bash
# Conectar a MySQL
mysql -u root -p

# Crear database y usuario
CREATE DATABASE wordpress_redespro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'wp_redespro'@'localhost' IDENTIFIED BY 'contraseña_segura_aqui';
GRANT ALL PRIVILEGES ON wordpress_redespro.* TO 'wp_redespro'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

#### Paso 1.3: Instalar WordPress

```bash
# Copiar configuración
cp wp-config-sample.php wp-config.php

# Editar wp-config.php
nano wp-config.php
```

```php
// Database
define( 'DB_NAME', 'wordpress_redespro' );
define( 'DB_USER', 'wp_redespro' );
define( 'DB_PASSWORD', 'contraseña_segura_aqui' );
define( 'DB_HOST', 'localhost' );
define( 'DB_CHARSET', 'utf8mb4' );
define( 'DB_COLLATE', 'utf8mb4_unicode_ci' );

// Security Keys (generar en https://api.wordpress.org/secret-key/1.1/salt/)
define('AUTH_KEY',         'pon-esto-unico-aqui');
define('SECURE_AUTH_KEY',  'pon-esto-unico-aqui');
define('LOGGED_IN_KEY',    'pon-esto-unico-aqui');
define('NONCE_KEY',        'pon-esto-unico-aqui');
define('AUTH_SALT',        'pon-esto-unico-aqui');
define('SECURE_AUTH_SALT', 'pon-esto-unico-aqui');
define('LOGGED_IN_SALT',   'pon-esto-unico-aqui');
define('NONCE_SALT',       'pon-esto-unico-aqui');

// Table prefix
$table_prefix = 'wp_';

// Debug (desactivar en producción)
define( 'WP_DEBUG', false );
```

#### Paso 1.4: Instalar Plugins Requeridos

```bash
# Ir a wp-admin e instalar vía UI O usar WP-CLI

# Con WP-CLI (recomendado)
wp plugin install woocommerce --activate
wp plugin install woocommerce-subscriptions --activate
wp plugin install wpgraphql --activate
wp plugin install wp-graphql-woocommerce --activate
wp plugin install advanced-custom-fields --activate
wp plugin install wordpress-seo --activate

# Configurar permisos de plugin
chown -R www-data:www-data wp-content/plugins/
```

---

### FASE 2: Migración de Base de Datos (1 hora)

#### Paso 2.1: Exportar Datos de PostgreSQL

```bash
# Conectar a PostgreSQL
psql -U redespro_user -d redespro

# Exportar usuarios
COPY (
  SELECT id, email, "firstName", "lastName", "passwordHash", 
         "trialStartedAt", "createdAt"
  FROM users
) TO '/tmp/users_export.csv' WITH CSV HEADER;

# Exportar suscripciones
COPY (
  SELECT id, "userId", plan, status, "billingCycle",
         "currentPeriodStart", "currentPeriodEnd",
         "wooSubscriptionId"
  FROM subscriptions
) TO '/tmp/subscriptions_export.csv' WITH CSV HEADER;

# Exportar posts programados
COPY (
  SELECT id, "userId", title, content, status, 
         "scheduledFor", "platform", "metadata"
  FROM scheduled_posts
) TO '/tmp/posts_export.csv' WITH CSV HEADER;

\q
```

#### Paso 2.2: Importar Usuarios a WordPress

```bash
# Crear script de importación
nano /tmp/import_users.php
```

```php
<?php
// Ejecutar desde línea de comandos de WordPress
// wp shell < import_users.php

require_once 'wp-load.php';

$csv = array_map('str_getcsv', file('/tmp/users_export.csv'));
array_shift($csv); // Remove header

foreach ($csv as $row) {
    $user_id = $row[0];
    $email = $row[1];
    $first_name = $row[2];
    $last_name = $row[3];
    $password_hash = $row[4];
    $trial_started = $row[5];
    
    // Check if user exists
    $user = get_user_by('email', $email);
    
    if (!$user) {
        // Create user
        $user_id = wp_create_user($email, wp_generate_password(32), $email);
        
        if (!is_wp_error($user_id)) {
            // Update metadata
            update_user_meta($user_id, 'first_name', $first_name);
            update_user_meta($user_id, 'last_name', $last_name);
            update_user_meta($user_id, 'redespro_original_id', $user_id);
            update_user_meta($user_id, 'trial_started_at', $trial_started);
            
            echo "User created: $email\n";
        }
    }
}
?>
```

#### Paso 2.3: Mantener PostgreSQL para Datos de Redes Pro

```sql
-- En PostgreSQL, mantener tablas específicas de Redes Pro
-- WordPress usará MySQL para sus datos

-- Tablas que se quedan en PostgreSQL:
-- - scheduled_posts
-- - social_connections
-- - user_media
-- - instagram_metrics_history
-- - facebook_metrics_history
-- - business_profiles
-- - content_strategies
-- - agent_learnings
```

---

### FASE 3: Configurar Next.js para WordPress (1 hora)

#### Paso 3.1: Actualizar next.config.mjs

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  assetPrefix: process.env.NEXT_PUBLIC_ASSET_PREFIX || '',
  
  typescript: {
    ignoreBuildErrors: true,
  },
  
  images: {
    unoptimized: true,
    domains: ['tu-servidor.com'],
  },
  
  // Para producción con WordPress
  output: 'standalone',
  
  env: {
    WORDPRESS_URL: process.env.WORDPRESS_URL || 'https://redespro.app',
    WORDPRESS_API_URL: process.env.WORDPRESS_API_URL || 'https://redespro.app/graphql',
  },
}

export default nextConfig
```

#### Paso 3.2: Crear Cliente WordPress GraphQL

```typescript
// lib/wordpress-graphql.ts
import { request } from 'graphql-request';

const WORDPRESS_API_URL = process.env.WORDPRESS_API_URL || 'http://localhost/graphql';

export interface WordPressUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  wooSubscriptions?: {
    nodes: Array<{
      id: string;
      status: string;
      nextPaymentDate: string;
    }>;
  };
}

export async function getWordPressUser(userId: string): Promise<WordPressUser | null> {
  const query = `
    query GetUser($id: ID!) {
      user(id: $id, idType: DATABASE_ID) {
        id
        username
        email
        firstName
        lastName
        wooSubscriptions {
          nodes {
            id
            status
            nextPaymentDate
          }
        }
      }
    }
  `;

  try {
    const data = await request(WORDPRESS_API_URL, query, { id: userId });
    return data.user;
  } catch (error) {
    console.error('Error fetching WordPress user:', error);
    return null;
  }
}

export async function syncWordPressSubscription(
  wordpressUserId: number,
  subscriptionData: any
) {
  // Mutation para sincronizar suscripción
  const mutation = `
    mutation UpdateSubscription($input: UpdateSubscriptionInput!) {
      updateSubscription(input: $input) {
        subscription {
          id
          status
        }
      }
    }
  `;

  try {
    await request(WORDPRESS_API_URL, mutation, {
      input: {
        id: wordpressUserId,
        ...subscriptionData,
      },
    });
  } catch (error) {
    console.error('Error syncing subscription:', error);
  }
}
```

#### Paso 3.3: Actualizar Auth para WordPress

```typescript
// hooks/use-auth.ts (actualizar)
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      // Try WordPress first via GraphQL
      const wpUser = await getWordPressUser(currentUserId);
      
      if (wpUser) {
        setUser({
          id: wpUser.id,
          email: wpUser.email,
          firstName: wpUser.firstName,
          lastName: wpUser.lastName,
          // Mapear resto de campos
        });
      } else {
        // Fallback to Next.js API
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        }
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ... resto del hook
}
```

---

### FASE 4: Configurar Nginx como Proxy Reverso (30 minutos)

#### Paso 4.1: Configurar Nginx

```bash
sudo nano /etc/nginx/sites-available/redespro
```

```nginx
# WordPress (sitio principal)
server {
    listen 80;
    listen 443 ssl;
    server_name redespro.app www.redespro.app;

    ssl_certificate /etc/letsencrypt/live/redespro.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/redespro.app/privkey.pem;

    root /var/www/wordpress;
    index index.php index.html;

    # WordPress rules
    location / {
        try_files $uri $uri/ /index.php?$args;
    }

    # PHP processing
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.1-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    # WooCommerce API
    location /wc-api {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # GraphQL API
    location /graphql {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# Next.js App (subdominio)
server {
    listen 80;
    listen 443 ssl;
    server_name app.redespro.app;

    ssl_certificate /etc/letsencrypt/live/app.redespro.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.redespro.app/privkey.pem;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static assets
    location /_next/static {
        proxy_pass http://localhost:5000/_next/static;
        proxy_cache_valid 200 30d;
        expires 30d;
    }
}
```

#### Paso 4.2: Habilitar Sitio y Reiniciar Nginx

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/redespro /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

### FASE 5: Configurar WooCommerce para Usuarios Existentes (1 hora)

#### Paso 5.1: Crear Productos de Suscripción

```bash
# En WordPress Admin > WooCommerce > Productos

# O vía WP-CLI
wp wc product create --name="Plan Emprende Mensual" --type=subscription --regular_price=25 --user=1
wp wc product create --name="Plan Crece Mensual" --type=subscription --regular_price=50 --user=1
wp wc product create --name="Plan Domina Mensual" --type=subscription --regular_price=100 --user=1
```

#### Paso 5.2: Mapear IDs de Productos

```typescript
// lib/plan-config.ts (actualizar)
export const WOOCOMMERCE_PRODUCT_IDS = {
  emprende: {
    monthly: process.env.WC_PLAN_EMPRENDE_MONTHLY || '101',
    annual: process.env.WC_PLAN_EMPRENDE_ANNUAL || '102',
  },
  crece: {
    monthly: process.env.WC_PLAN_CRECE_MONTHLY || '103',
    annual: process.env.WC_PLAN_CRECE_ANNUAL || '104',
  },
  domina: {
    monthly: process.env.WC_PLAN_DOMINA_MONTHLY || '105',
    annual: process.env.WC_PLAN_DOMINA_ANNUAL || '106',
  },
};
```

#### Paso 5.3: Configurar Webhooks

```bash
# En WordPress Admin > WooCommerce > Settings > Advanced > Webhooks

# Crear webhook para subscription_created
# URL: https://app.redespro.app/api/webhooks/woocommerce
# Secret: [generar y guardar en .env]
# Events: subscription_created, subscription_updated, subscription_cancelled
```

---

### FASE 6: Testing y Validación (1 hora)

#### Checklist de Testing

**WordPress:**
- [ ] Login de usuario funciona
- [ ] Usuarios importados aparecen en WordPress
- [ ] WooCommerce productos visibles
- [ ] Checkout de prueba funciona
- [ ] Webhooks se disparan correctamente

**Next.js:**
- [ ] Dashboard carga correctamente
- [ ] Login redirige a WordPress
- [ ] Sesión compartida funciona
- [ ] API endpoints responden
- [ ] Base de datos PostgreSQL accesible

**Integración:**
- [ ] Usuario registrado en WordPress puede acceder a Next.js
- [ ] Suscripción de WooCommerce sincronizada con Next.js
- [ ] Logout funciona en ambas plataformas
- [ ] Cookies compartidas correctamente

#### Comandos de Verificación

```bash
# Verificar WordPress
wp core version
wp plugin list --status=active
wp user list

# Verificar Next.js
curl -I https://app.redespro.app/api/health
curl -I https://app.redespro.app/dashboard

# Verificar PostgreSQL
psql -U redespro_user -d redespro -c "SELECT count(*) FROM users;"

# Verificar logs
tail -f /var/log/nginx/error.log
tail -f /var/log/php8.1-fpm.log
journalctl -u pm2-redespro -f
```

---

## 🔧 INTEGRACIÓN DE BASE DE DATOS

### Esquema Híbrido

```
┌─────────────────────────────────────┐
│         MySQL (WordPress)           │
│  - wp_users                         │
│  - wp_usermeta                      │
│  - wp_woocommerce_*                 │
│  - wp_wc_subscriptions_*            │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│      PostgreSQL (Redes Pro)         │
│  - users (referencia a wp_users)    │
│  - scheduled_posts                  │
│  - social_connections               │
│  - business_profiles                │
│  - content_strategies               │
│  - agent_learnings                  │
└─────────────────────────────────────┘
```

### Sincronización de Usuarios

```sql
-- En PostgreSQL, agregar columna para referencia a WordPress
ALTER TABLE users ADD COLUMN wordpress_user_id INTEGER;
CREATE INDEX idx_users_wordpress_id ON users(wordpress_user_id);

-- Trigger para sincronizar nuevos usuarios
CREATE OR REPLACE FUNCTION sync_user_to_wordpress()
RETURNS TRIGGER AS $$
BEGIN
    -- Lógica para crear usuario en WordPress vía API
    -- O marcar para sincronización asíncrona
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

## 📦 DEPLOYMENT EN PRODUCCIÓN

### Script de Deployment

```bash
#!/bin/bash
# deploy.sh

set -e

echo "🚀 Starting deployment..."

# 1. Build Next.js
echo "Building Next.js..."
cd /var/www/redespro-next
npm install
npm run build

# 2. Restart PM2
echo "Restarting PM2..."
pm2 restart redes-pro
pm2 save

# 3. Clear WordPress cache
echo "Clearing WordPress cache..."
cd /var/www/wordpress
wp cache flush
wp transient delete --all

# 4. Verify services
echo "Verifying services..."
curl -f http://localhost:5000/api/health || exit 1
wp core version || exit 1

echo "✅ Deployment complete!"
```

### Configurar PM2

```bash
# Instalar PM2 globalmente
npm install -g pm2

# Iniciar aplicación
cd /var/www/redespro-next
pm2 start npm --name "redes-pro" -- run dev

# Configurar para producción
pm2 start npm --name "redes-pro" -- start

# Auto-start on boot
pm2 startup systemd
pm2 save

# Monitorear
pm2 monit
pm2 logs redes-pro
```

---

## 🧪 TESTING POST-MIGRACIÓN

### Tests Funcionales

```bash
# 1. Test registro de usuario
curl -X POST https://redespro.app/wp-json/wp/v2/users \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@test.com","password":"Test123!"}'

# 2. Test login
curl -X POST https://redespro.app/wp-json/jwt-auth/v1/token \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"Test123!"}'

# 3. Test acceso a dashboard
curl -I https://app.redespro.app/dashboard \
  -H "Cookie: wordpress_logged_in_XXX=XXX"

# 4. Test creación de post
curl -X POST https://app.redespro.app/api/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer XXX" \
  -d '{"title":"Test","content":"Test content"}'
```

### Monitoreo

```bash
# Instalar New Relic o similar
# Configurar alertas para:
# - Error rate > 1%
# - Response time > 2s
# - Database connection failures
# - PM2 process down
```

---

## 🔄 ROLLBACK PLAN

### Si Algo Sale Mal

```bash
# 1. Detener Next.js
pm2 stop redes-pro

# 2. Restaurar WordPress backup
cd /var/www/wordpress
wp db import /backups/wordpress-backup-YYYYMMDD.sql

# 3. Restaurar PostgreSQL backup
psql -U redespro_user -d redespro < /backups/postgres-backup-YYYYMMDD.sql

# 4. Restaurar wp-content
tar -xzf /backups/wp-content-backup-YYYYMMDD.tar.gz -C /var/www/wordpress/

# 5. Reiniciar servicios
systemctl restart php8.1-fpm
systemctl restart nginx
pm2 start redes-pro
```

### Contactos de Emergencia

- **Desarrollador Principal:** [nombre@email.com]
- **SysAdmin:** [nombre@email.com]
- **Soporte WordPress:** [soporte@agency.com]

---

## 🛠️ MANTENIMIENTO POST-MIGRACIÓN

### Tareas Diarias

```bash
# Verificar logs
pm2 logs redes-pro --lines 100
tail -50 /var/log/nginx/error.log

# Verificar backups
ls -lh /backups/

# Verificar espacio en disco
df -h
```

### Tareas Semanales

```bash
# Actualizar WordPress
wp core update
wp plugin update --all
wp theme update --all

# Limpiar cache
wp cache flush
wp transient delete --all

# Optimizar database
wp db optimize
wp db clean
```

### Tareas Mensuales

```bash
# Security audit
wp security audit

# Performance test
wp perf score

# Backup test (restaurar en staging)
# Review error logs
# Update documentation
```

---

## 📊 CRONOGRAMA DE MIGRACIÓN

| Fase | Duración | Responsable | Estado |
|------|----------|-------------|--------|
| **Preparación** | 1 hora | DevOps | ⏳ Pendiente |
| **Backup** | 30 min | DevOps | ⏳ Pendiente |
| **WordPress Setup** | 1 hora | DevOps | ⏳ Pendiente |
| **DB Migration** | 1 hora | Backend | ⏳ Pendiente |
| **Next.js Config** | 1 hora | Frontend | ⏳ Pendiente |
| **Nginx Config** | 30 min | DevOps | ⏳ Pendiente |
| **WooCommerce** | 1 hora | Backend | ⏳ Pendiente |
| **Testing** | 1 hora | QA | ⏳ Pendiente |
| **Deploy** | 30 min | DevOps | ⏳ Pendiente |

**Total:** 7 horas

---

## ✅ CHECKLIST FINAL

### Pre-Migración
- [ ] Backups completados y verificados
- [ ] Servidor WordPress listo
- [ ] Plugins instalados
- [ ] DNS configurado
- [ ] SSL certificates generados

### Durante Migración
- [ ] Usuarios importados
- [ ] Productos WooCommerce creados
- [ ] Next.js configurado
- [ ] Nginx configurado
- [ ] Webhooks configurados

### Post-Migración
- [ ] Tests funcionales aprobados
- [ ] Monitoreo configurado
- [ ] Documentación actualizada
- [ ] Equipo capacitado
- [ ] Rollback plan probado

---

## 📞 SOPORTE POST-MIGRACIÓN

### Recursos

- **Documentación WordPress:** https://wordpress.org/support/
- **Documentación WooCommerce:** https://woocommerce.com/documentation/
- **Documentación WPGraphQL:** https://www.wpgraphql.com/docs/
- **Documentación Next.js:** https://nextjs.org/docs

### Comunidades

- WordPress España: https://wordpress.org/support/forum/espanol/
- WooCommerce Community: https://woocommerce.com/community/
- Next.js Discord: https://discord.gg/nextjs

---

**Documento Creado:** 1 de abril de 2026  
**Próxima Revisión:** Después de primera migración a producción  
**Versión:** 1.0
