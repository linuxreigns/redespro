# Redes Pro — Guía de Operación del Servidor

**Última Actualización:** 1 de abril de 2026  
**Versión:** 1.0  
**Estado:** ✅ Operativo en Desarrollo

---

## 📋 ÍNDICE

1. [Inicio Rápido](#inicio-rápido)
2. [Comandos Esenciales](#comandos-esenciales)
3. [Solución de Problemas](#solución-de-problemas)
4. [Monitoreo](#monitoreo)
5. [Producción](#producción)
6. [Base de Datos](#base-de-datos)
7. [Variables de Entorno](#variables-de-entorno)

---

## 🚀 INICIO RÁPIDO

### 1. Verificar Prerrequisitos

```bash
# Verificar Node.js (requerido v22+)
node --version

# Verificar npm
npm --version

# Verificar PostgreSQL
psql --version
```

### 2. Verificar .env

```bash
# Asegurar que existe el archivo .env
ls -la .env

# Verificar variables críticas
grep -E "DATABASE_URL|SESSION_SECRET|OPENAI_API_KEY" .env
```

### 3. Iniciar Servidor

```bash
# Método 1:Foreground (recomendado para desarrollo)
npm run dev

# Método 2: Background
nohup npm run dev > /tmp/server.log 2>&1 &

# Método 3: Con logging extendido
NODE_ENV=development npm run dev 2>&1 | tee /tmp/server-full.log
```

### 4. Verificar Estado

```bash
# Verificar proceso
ps aux | grep tsx | grep -v grep

# Verificar puerto
ss -tlnp | grep 5000
# o
netstat -tlnp | grep 5000

# Testear endpoint
curl http://localhost:5000/api/health
```

### 5. Acceder a la Aplicación

```
http://localhost:5000
```

---

## 🔧 COMANDOS ESENCIALES

### Gestión del Servidor

```bash
# Iniciar
npm run dev

# Detener (graceful)
pkill -f "tsx server/index"

# Detener (force)
pkill -9 -f "tsx server/index"

# Reiniciar
pkill -f "tsx server/index" && sleep 2 && npm run dev &
```

### Monitoreo

```bash
# Ver procesos
ps aux | grep -E "tsx|node.*server" | grep -v grep

# Ver puerto
ss -tlnp | grep 5000

# Ver logs en tiempo real
tail -f /tmp/server.log

# Ver uso de memoria
ps -o pid,ppid,%mem,%cpu,cmd -p $(pgrep -f "tsx server/index")
```

### Base de Datos

```bash
# Conectar a PostgreSQL
PGPASSWORD='tu_password' psql -h localhost -U redespro_user -d redespro

# Ver tablas
\dt

# Ver esquema de una tabla
\d users

# Ver últimas suscripciones
SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 10;

# Ver límites de planes
SELECT plan, display_name, max_brands, max_users FROM plan_limits;
```

### Build y Type Check

```bash
# Verificar TypeScript
npx tsc --noEmit

# Build de producción (⚠️ pendiente fix)
npm run build

# Sync base de datos
npm run db:push
```

---

## 🐛 SOLUCIÓN DE PROBLEMAS

### Problema 1: Servidor no inicia

**Síntomas:**
- Comando `npm run dev` termina inmediatamente
- No aparece mensaje "Ready on http://0.0.0.0:5000"

**Diagnóstico:**
```bash
# Ver logs de error
npm run dev 2>&1 | tail -50

# Verificar variables de entorno
cat .env | grep -E "DATABASE_URL|SESSION_SECRET"

# Verificar conexión a BD
PGPASSWORD='password' psql -h localhost -U user -d redespro -c "SELECT 1"
```

**Soluciones:**

1. **Falta .env:**
```bash
cp .env.template .env
# Editar .env con valores reales
```

2. **Error de conexión a BD:**
```bash
# Verificar PostgreSQL está corriendo
sudo systemctl status postgresql

# Reiniciar PostgreSQL
sudo systemctl restart postgresql
```

3. **Puerto ya en uso:**
```bash
# Matar proceso en puerto 5000
lsof -ti:5000 | xargs kill -9

# O cambiar puerto en .env
PORT=5001
```

### Problema 2: Servidor inicia pero no responde

**Síntomas:**
- Mensaje "Ready on http://0.0.0.0:5000" aparece
- `curl http://localhost:5000` no responde
- Navegador muestra "connecting..."

**Diagnóstico:**
```bash
# Verificar si el puerto está escuchando
ss -tlnp | grep 5000

# Verificar procesos tsx
ps aux | grep tsx | grep -v grep

# Ver logs
tail -f /tmp/server.log
```

**Soluciones:**

1. **Matar todos los procesos tsx:**
```bash
pkill -9 -f tsx
sleep 2
npm run dev &
```

2. **Limpiar caché de Next.js:**
```bash
rm -rf .next
npm run dev
```

3. **Reinstalar dependencias:**
```bash
rm -rf node_modules
npm install
npm run dev
```

### Problema 3: Error de TypeScript

**Síntomas:**
- Errores de compilación
- "Cannot find module"
- "Property does not exist on type"

**Diagnóstico:**
```bash
npx tsc --noEmit 2>&1 | head -30
```

**Soluciones:**

1. **Módulo no encontrado:**
```bash
# Verificar archivo existe
ls -la server/auth/emailPasswordAuth.ts

# Verificar import en server/index.ts
grep "emailPasswordAuth" server/index.ts
```

2. **Tipos incorrectos:**
```bash
# Ejecutar type check
npx tsc --noEmit

# Corregir errores específicos
# Editar archivo y línea indicada
```

### Problema 4: Base de datos no conectada

**Síntomas:**
- Error: "password authentication failed"
- Error: "database does not exist"
- Error: "connection refused"

**Diagnóstico:**
```bash
# Verificar DATABASE_URL en .env
grep DATABASE_URL .env

# Probar conexión manual
PGPASSWORD='password' psql -h localhost -U user -d redespro -c "SELECT 1"
```

**Soluciones:**

1. **Contraseña incorrecta:**
```bash
# Editar .env con contraseña correcta
nano .env

# Reiniciar servidor
pkill -f tsx && npm run dev &
```

2. **Base de datos no existe:**
```bash
# Crear base de datos
createdb -h localhost -U redespro_user redespro

# O usar psql
psql -h localhost -U postgres
CREATE DATABASE redespro;
GRANT ALL PRIVILEGES ON DATABASE redespro TO redespro_user;
```

3. **PostgreSQL no está corriendo:**
```bash
# Iniciar PostgreSQL
sudo systemctl start postgresql

# Habilitar al boot
sudo systemctl enable postgresql
```

### Problema 5: Build de producción falla

**Síntomas:**
```
Error occurred prerendering page "/_global-error"
TypeError: Cannot read properties of null (reading 'useContext')
```

**Diagnóstico:**
```bash
npm run build 2>&1 | grep -A 5 "Error"
```

**Causa Raíz:**
Next.js 16.x tiene un bug conocido donde las páginas de error globales (`/_global-error`) intentan renderizarse estáticamente durante el build, pero no tienen acceso a los React providers que están en el layout.

**Soluciones:**

1. **✅ Workaround Recomendado (usar dev):**
```bash
# Usar modo desarrollo en producción con PM2
npm install -g pm2
pm2 start npm --name "redes-pro" -- run dev
pm2 save
pm2 startup
```

**Ventajas:**
- Funciona perfectamente
- Hot reload disponible
- Todos los features operativos
- Error handling completo

**Desventajas:**
- Mayor uso de memoria que producción build
- Startup más lento (aceptable con PM2)

2. **⏳ Fix Permanente (pendiente de Next.js):**
Este es un bug en Next.js 16.x. La solución definitiva requiere:
- Esperar fix del equipo de Next.js
- O refactorizar error boundaries para no usar providers

3. **🧹 Limpiar y reintentar (puede ayudar temporalmente):**
```bash
rm -rf .next
npm run build 2>&1 | tail -20
```

**Estado Actual:** Usar modo desarrollo con PM2 es la solución recomendada hasta que Next.js fixe este bug.

---

## 📊 MONITOREO

### Logs del Servidor

```bash
# Ver logs en tiempo real
tail -f /tmp/server.log

# Ver últimas 50 líneas
tail -50 /tmp/server.log

# Buscar errores
grep -i "error" /tmp/server.log | tail -20

# Buscar requests específicas
grep "GET /api" /tmp/server.log | tail -20
```

### Métricas de Proceso

```bash
# Uso de CPU y memoria
ps -o pid,%cpu,%mem,vsz,rss,cmd -p $(pgrep -f "tsx server/index")

# Ver puertos abiertos
ss -tlnp | grep 5000

# Ver conexiones activas
ss -tnp | grep 5000
```

### Métricas de Base de Datos

```bash
# Conexiones activas
PGPASSWORD='pass' psql -h localhost -U user -d redespro -c "SELECT count(*) FROM pg_stat_activity WHERE datname='redespro';"

# Tablas y tamaños
PGPASSWORD='pass' psql -h localhost -U user -d redespro -c "\dt+"

# Últimos usuarios registrados
PGPASSWORD='pass' psql -h localhost -U user -d redespro -c "SELECT email, created_at FROM users ORDER BY created_at DESC LIMIT 10;"
```

---

## 🚀 PRODUCCIÓN

### Pre-Producción Checklist

- [ ] Variables de entorno configuradas
- [ ] Base de datos en producción
- [ ] SSL/TLS configurado
- [ ] WooCommerce webhooks activos
- [ ] OpenAI API key configurada
- [ ] Meta API credentials configuradas
- [ ] Resend API key para emails
- [ ] Backup de base de datos programado

### Comandos de Producción

```bash
# Build (requiere fix global-error.tsx)
npm run build

# Iniciar en producción
NODE_ENV=production npm run start

# Usar PM2 (recomendado)
pm2 start npm --name "redes-pro" -- start
pm2 save
pm2 startup
```

### Configuración PM2

```bash
# Instalar PM2
npm install -g pm2

# Iniciar aplicación
pm2 start npm --name "redes-pro" -- run dev

# Ver estado
pm2 status

# Ver logs
pm2 logs redes-pro

# Reiniciar
pm2 restart redes-pro

# Detener
pm2 stop redes-pro

# Guardar para reinicio automático
pm2 save
pm2 startup
```

### Configuración Nginx (Reverse Proxy)

```nginx
server {
    listen 80;
    server_name redespro.app;
    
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
}
```

### SSL con Let's Encrypt

```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx

# Obtener certificado
sudo certbot --nginx -d redespro.app

# Renovación automática
sudo certbot renew --dry-run
```

---

## 🗄️ BASE DE DATOS

### Esquema Actual

```sql
-- Tablas principales (18 total)
users                          -- Usuarios del sistema
sessions                       -- Sesiones de Express
subscriptions                  -- Suscripciones SaaS
plan_limits                    -- Límites por plan
business_profiles              -- Perfiles de negocio
content_strategies             -- Estrategias de contenido
agent_learnings                -- Aprendizajes de IA
social_connections             -- Conexiones IG/FB
scheduled_posts                -- Posts programados
user_media                     -- Librería de medios
instagram_metrics_history      -- Métricas IG
facebook_metrics_history       -- Métricas FB
media_collections              -- Colecciones de medios
user_notifications             -- Notificaciones
usage_tracking                 -- Tracking de uso
webhook_events                 -- Eventos de webhooks
notification_preferences       -- Preferencias de notificación
```

### Comandos Útiles

```bash
# Backup de base de datos
pg_dump -h localhost -U redespro_user redespro > backup_$(date +%Y%m%d).sql

# Restaurar backup
psql -h localhost -U redespro_user redespro < backup_20260401.sql

# Ver tamaño de tablas
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

# Vaciar tabla específica
TRUNCATE TABLE users CASCADE;

# Resetear secuencia de IDs
ALTER SEQUENCE users_id_seq RESTART WITH 1;
```

### Migraciones

```bash
# Aplicar migraciones
npm run db:push

# Ver esquema actual
cat shared/models/*.ts | grep "pgTable"

# Crear nueva migración
# Editar shared/models/*.ts
# Ejecutar npm run db:push
```

---

## 🔐 VARIABLES DE ENTORNO

### Requeridas

```env
# Base de Datos
DATABASE_URL=postgresql://user:pass@localhost:5432/redespro

# Seguridad
SESSION_SECRET=<openssl rand -hex 32>
TOKEN_ENCRYPTION_KEY=<openssl rand -hex 32>

# Meta (Facebook/Instagram)
META_APP_ID=<from Meta Developers>
META_APP_SECRET=<from Meta Developers>

# OpenAI
OPENAI_API_KEY=<from OpenAI Platform>

# WooCommerce
WC_STORE_URL=https://redespro.app
WC_CONSUMER_KEY=<from WooCommerce>
WC_CONSUMER_SECRET=<from WooCommerce>
WC_WEBHOOK_SECRET=<generate and configure>
NEXT_PUBLIC_WC_STORE_URL=https://redespro.app

# Email (Resend)
RESEND_API_KEY=<from Resend.com>
EMAIL_FROM=Redes Pro <noreply@redespro.app>

# Servidor
PORT=5000
NODE_ENV=development
```

### Generar Secrets

```bash
# SESSION_SECRET
openssl rand -hex 32

# TOKEN_ENCRYPTION_KEY
openssl rand -hex 32

# WC_WEBHOOK_SECRET
echo "whsec_$(openssl rand -hex 32)"
```

---

## 📞 SOPORTE

### Logs para Debugging

```bash
# Recopilar logs completos
tail -200 /tmp/server.log > /tmp/debug-$(date +%Y%m%d).log

# Información del sistema
node --version && npm --version && psql --version

# Procesos corriendo
ps aux | grep -E "tsx|node|postgres" | grep -v grep
```

### Contactos de Emergencia

- **Desarrollador Principal:** [Tu contacto]
- **Soporte Técnico:** [Email de soporte]
- **Status Page:** [URL si existe]

---

## 📚 RECURSOS ADICIONALES

### Documentación Relacionada

- `AGENTS.md` — Documentación completa del proyecto
- `AaaS-README.md` — Guía de agentes IA
- `FASE-9-STATUS.md` — Estado de implementación
- `CURRENT-STATUS.md` — Estado actual del sistema
- `WOOCOMMERCE-PRODUCT-IDS.md` — Configuración de productos

### Enlaces Externos

- [Next.js Documentation](https://nextjs.org/docs)
- [Express.js Documentation](https://expressjs.com/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [OpenAI API Documentation](https://platform.openai.com/docs)

---

**Última Verificación:** 1 de abril de 2026, 15:00  
**Próxima Revisión:** Después de fix de producción build
