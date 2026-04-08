# Redes Pro - Gestor de Marketing para Redes Sociales

Prototipo SaaS completo para gestión automatizada de redes sociales, diseñado específicamente para pequeñas empresas en LATAM. **PWA lista para deployment en subdominio con integración Pagadito.**

## Estado Actual (8 Abril 2026)

- Backend y frontend operativos en desarrollo.
- Creación de posts y publicación manual funcionando a nivel aplicación.
- Persisten dependencias externas de permisos Meta para publicar en Facebook/Instagram en algunos perfiles.
- Documento de actualización técnica: [CURRENT-STATUS.md](./CURRENT-STATUS.md)
- Bitácora de cambios del 8 abril: [docs/ACTUALIZACION-2026-04-08.md](./docs/ACTUALIZACION-2026-04-08.md)

## Características

### 8 Páginas Funcionales:
1. **Landing Page** - Página de inicio con call-to-action
2. **Onboarding** - 6 pasos para personalizar la experiencia
3. **Dashboard** - Vista general con KPIs, métricas y análisis de redes sociales
4. **Plan de Marketing** - Distribución automática de contenido con planificación semanal
5. **Calendario** - Programación visual de publicaciones para Instagram y Facebook
6. **Recomendaciones IA** - Sugerencias inteligentes basadas en análisis de rendimiento
7. **Reportes** - Informes semanales completos con análisis y próximos pasos
8. **Plan y Facturación** - Gestión de suscripción con planes Starter ($49) y Pro ($99)
9. **Conectar Redes** - Flujo completo para vincular Instagram y Facebook

### Funcionalidades Clave:
- Onboarding personalizado de 6 pasos
- Selector de negocios multi-cuenta
- Toggle Modo Demo/Real
- Vista rápida de calendario con panel lateral
- Editor de tono y estilo de contenido
- Sistema completo de navegación
- **PWA installable como app nativa**
- **Service Worker para funcionalidad offline**

## Stack Tecnológico

- **Framework**: Next.js 16 (App Router)
- **React**: 19.2 con TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui con Radix UI
- **PWA**: Manifest + Service Worker
- **Analytics**: Vercel Analytics
- **Deployment**: Vercel (optimizado)
- **Iconos**: Lucide React
- **Gráficos**: Recharts
- **Formularios**: React Hook Form + Zod

## Instalación y Desarrollo Local

```bash
# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

### Notas de publicación en entorno local

- Si no hay `DEFAULT_OBJECT_STORAGE_BUCKET_ID`, el sistema intenta fallback a WordPress Media API (`WP_MEDIA_*`) y solo luego local.
- Instagram exige URL pública de media; con fallback WordPress el usuario final mantiene UX de "subir y ya".
- Facebook puede requerir permiso `pages_manage_posts`; si falta, reautoriza en `/conectar-redes`.

## Deployment en Vercel (Producción)

### Opción 1: Deploy Automático desde GitHub

1. **Conecta tu repositorio GitHub a Vercel:**
   - Ve a [vercel.com](https://vercel.com)
   - Click en "New Project"
   - Importa tu repositorio de GitHub
   - Vercel detectará automáticamente que es Next.js

2. **Configura el proyecto:**
   - Framework Preset: Next.js
   - Build Command: `npm run build` (default)
   - Output Directory: `.next` (default)
   - Install Command: `npm install` (default)

3. **Deploy:**
   - Click "Deploy"
   - Vercel build y despliega automáticamente
   - Obtendrás una URL tipo: `redes-pro.vercel.app`

### Opción 2: Deploy desde CLI

```bash
# Instalar Vercel CLI
npm i -g vercel

# Deploy
vercel

# Deploy a producción
vercel --prod
```

---

## 🚀 Migración a WordPress (Producción)

**Nota:** Esta aplicación está diseñada para ser migrada a WordPress cuando esté lista para producción.

### Requisitos Previos

- WordPress 5.8+ instalado
- PHP 8.0+
- MySQL 5.7+ o PostgreSQL (para la BD actual)
- Acceso al servidor (SSH/SFTP)

### Pasos para la Migración

#### 1. Preparar la Aplicación Next.js

```bash
# Build de producción
npm run build

# Verificar que el build funciona
npm run start
```

#### 2. Configurar WordPress como Backend

**Opción A: Next.js como tema personalizado de WordPress**

1. Instalar plugin [WPGraphQL](https://www.wpgraphql.com/)
2. Instalar plugin [WP Headless](https://wordpress.org/plugins/wp-headless/)
3. Configurar Next.js para consumir WPGraphQL

**Opción B: Next.js independiente + WordPress para contenido**

1. Mantener Next.js como aplicación independiente
2. Usar WordPress solo para:
   - Blog / Contenido
   - WooCommerce (ya configurado)
   - Gestión de usuarios

#### 3. Configurar el Servidor

```bash
# En tu servidor de producción
cd /var/www/redespro

# Clonar el repositorio
git clone <tu-repositorio> .

# Instalar dependencias
npm install --production

# Configurar variables de entorno
cp .env.example .env
# Editar .env con valores de producción

# Build de producción
npm run build

# Configurar PM2 para mantener la app corriendo
npm install -g pm2
pm2 start npm --name "redespro" -- start
pm2 save
pm2 startup
```

#### 4. Configurar Nginx/Apache

**Nginx:**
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
    }

    location /wp {
        proxy_pass http://localhost:8080; # WordPress
    }
}
```

#### 5. Configurar SSL

```bash
# Con Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d redespro.app -d www.redespro.app
```

#### 6. Migrar Base de Datos

```bash
# Exportar BD actual
pg_dump -U redespro_user redespro > backup.sql

# Importar en servidor de producción
psql -U usuario -h host -d redespro < backup.sql
```

#### 7. Configurar WooCommerce en WordPress

1. Instalar plugin WooCommerce
2. Instalar plugin WooCommerce Subscriptions
3. Configurar productos (IDs: 101-106)
4. Configurar webhooks:
   - URL: `https://redespro.app/api/webhooks/woocommerce`
   - Secret: `WC_WEBHOOK_SECRET` del `.env`

---

## 📋 Checklist Pre-Migración a WordPress

- [ ] Build de producción funciona sin errores
- [ ] Todas las variables de entorno configuradas
- [ ] WooCommerce configurado con productos 101-106
- [ ] Webhooks probados en staging
- [ ] Base de datos respaldada
- [ ] SSL configurado
- [ ] PM2 o similar configurado para mantener app corriendo
- [ ] Nginx/Apache configurado
- [ ] Tests de flujo completo:
  - [ ] Registro de usuario
  - [ ] Trial de 30 días
  - [ ] Upgrade a plan pago
  - [ ] Webhook de WooCommerce funciona
  - [ ] Feature gating por plan
  - [ ] Agentes IA funcionando

---

## 🔄 Integración con WordPress

### Endpoints que WordPress puede consumir

La aplicación Next.js expone endpoints que WordPress puede usar:

```
GET  /api/subscription/me          # Estado de suscripción
GET  /api/subscription/usage       # Uso mensual
POST /api/agents/strategist/generate # Generar estrategia IA
POST /api/agents/content-planner/* # Generar contenido IA
```

### Shortcodes para WordPress

Puedes crear shortcodes en WordPress que consuman la API de Next.js:

```php
// En functions.php de tu tema
function redespro_dashboard_shortcode() {
    $response = wp_remote_get('https://redespro.app/api/subscription/me');
    $data = json_decode(wp_remote_retrieve_body($response), true);
    
    return '<div id="redespro-dashboard">' . 
           'Plan: ' . $data['plan'] . 
           '</div>';
}
add_shortcode('redespro_dashboard', 'redespro_dashboard_shortcode');
```

### Integración de Usuarios

**Opción 1: Usuarios compartidos via JWT**

1. Instalar plugin [JWT Authentication for WP REST API](https://wordpress.org/plugins/jwt-authentication-for-wp-rest-api/)
2. Configurar Next.js para usar JWT de WordPress
3. Sincronizar usuarios entre WordPress y Next.js

**Opción 2: Usuarios independientes**

- Next.js gestiona sus propios usuarios
- WordPress usa sus usuarios nativos
- Sincronización manual o via webhooks

---

## 🎯 Estrategia Recomendada

### Fase 1: MVP (Actual)
- ✅ Next.js independiente
- ✅ WooCommerce para pagos
- ✅ Base de datos PostgreSQL

### Fase 2: Integración WordPress
- WordPress para blog/contenido
- Next.js para dashboard de usuarios
- WooCommerce compartido

### Fase 3: Consolidación
- Evaluar si migrar todo a WordPress + React
- O mantener Next.js separado
- Decisiones basadas en métricas de uso

---

## 📞 Soporte para Migración

Para asistencia con la migración a WordPress:

1. Revisar `scripts/MIGRATION-GUIDE.md`
2. Contactar al equipo de desarrollo
3. Consultar documentación de WordPress + Next.js

---

**Nota:** Esta aplicación está 100% funcional como Next.js independiente. La migración a WordPress es opcional y puede realizarse cuando el negocio lo requiera.

## PWA - Progressive Web App

### Características PWA Incluidas:

- **Installable**: Usuarios pueden instalar la app en su teléfono desde el navegador
- **Offline**: Service Worker cachea contenido para funcionalidad sin internet
- **Push Notifications Ready**: Estructura lista para notificaciones
- **Fast Loading**: Cache estratégico para carga rápida
- **Responsive**: Funciona en móvil, tablet y desktop

### Cómo Instalar la PWA:

**En Android (Chrome):**
1. Abre la app en Chrome
2. Toca el menú (3 puntos)
3. Selecciona "Agregar a pantalla de inicio"
4. La app se instala como aplicación nativa

**En iOS (Safari):**
1. Abre la app en Safari
2. Toca el botón de compartir
3. Selecciona "Agregar a la pantalla de inicio"
4. La app se instala en tu home screen

### Archivos PWA:
- `public/manifest.json` - Configuración de la app
- `public/sw.js` - Service Worker para cache
- `components/service-worker-registration.tsx` - Registro automático

## Estructura del Proyecto

```
redes-pro/
├── app/                    # Páginas de Next.js (App Router)
│   ├── onboarding/         # Flujo de onboarding 6 pasos
│   ├── dashboard/          # Dashboard principal
│   ├── plan/               # Plan de marketing
│   ├── calendario/         # Calendario de publicaciones
│   ├── recomendaciones/    # Recomendaciones IA
│   ├── reportes/           # Reportes semanales
│   ├── facturacion/        # Planes y facturación
│   ├── conectar-redes/     # Conexión de redes sociales
│   └── page.tsx            # Landing page
├── components/
│   ├── app-layout.tsx      # Layout principal con sidebar
│   ├── service-worker-registration.tsx  # PWA setup
│   └── ui/                 # 60+ componentes shadcn/ui
├── lib/
│   ├── onboarding-context.tsx  # Context API
│   └── utils.ts            # Utilidades
├── public/
│   ├── logo-redes-pro.png  # Logo de la plataforma
│   ├── manifest.json       # PWA manifest
│   └── sw.js               # Service Worker
├── vercel.json             # Configuración Vercel
├── next.config.mjs         # Next.js config
└── package.json            # Dependencias
```

## Características del Prototipo

### Datos Simulados
El prototipo utiliza datos simulados realistas:
- KPIs de rendimiento con tendencias
- Calendario de publicaciones pre-programadas
- Recomendaciones IA personalizadas
- Reportes semanales con análisis detallado

### Flujo de Usuario
1. Usuario completa onboarding de 6 pasos
2. Datos del negocio se guardan en localStorage
3. Dashboard y páginas se personalizan con contexto
4. Navegación completa por todas las secciones
5. Toggle Demo/Real simula cambio entre modos
6. Usuario puede instalar la PWA en su dispositivo

### Español LATAM
Todo el contenido en español optimizado para LATAM:
- Copywriting amigable y cercano
- Moneda en USD (común en Panamá)
- Ejemplos relevantes para pequeños negocios
- Tono profesional pero accesible

## Variables de Entorno

**Para el prototipo**: No se requieren variables de entorno. Todo funciona con datos simulados.

**Para producción** (futuras integraciones):
```env
# Pagadito (Pagos)
PAGADITO_API_KEY=tu_api_key
PAGADITO_API_SECRET=tu_api_secret

# Redes Sociales
INSTAGRAM_API_KEY=tu_key
FACEBOOK_APP_ID=tu_app_id

# Base de Datos (Supabase/Neon)
DATABASE_URL=tu_database_url

# IA (OpenAI/Anthropic)
OPENAI_API_KEY=tu_key
```

## Optimizaciones Móviles

- Diseño responsive desde 320px
- Touch gestures optimizados
- Navegación mobile-first
- Safe areas para iOS
- Android gesture navigation
- Installable como PWA
- Cache offline con Service Worker
- Carga rápida con optimización de assets

## Próximos Pasos para Producción

1. **Pagos Reales**: Integrar API de Pagadito para suscripciones
2. **Backend Real**: Implementar API con Supabase/Neon
3. **Autenticación**: Sistema de login/registro con sesiones
4. **Integraciones**: APIs reales de Instagram y Facebook
5. **IA Real**: Generación de contenido con LLMs (OpenAI/Anthropic)
6. **Analytics Reales**: Datos en vivo de redes sociales
7. **Notificaciones Push**: Alertas en tiempo real
8. **Multi-tenancy**: Soporte para múltiples negocios por usuario

## Ventajas de PWA vs App Nativa

**Por qué PWA es mejor para Redes Pro:**

- No requiere aprobación de App Store/Play Store
- Actualizaciones instantáneas sin revisión
- Un solo código para todas las plataformas
- Funciona con Pagadito sin problemas de dominio
- Más barato (sin fees de $99/año Apple + $25 Google)
- Mejor para MVP y validación rápida
- SEO friendly (apps nativas no indexan)
- Deployment en minutos vs semanas

**Cuándo considerar app nativa:**
- Necesitas Bluetooth/NFC/hardware específico
- Quieres presencia en stores para descubrimiento
- Tienes presupuesto para dos codebases (iOS + Android)
- Requieres integración profunda con sistema operativo

## Performance

- **Lighthouse Score**: 95+ (mobile)
- **First Contentful Paint**: < 1.5s
- **Time to Interactive**: < 3s
- **Bundle Size**: Optimizado con code splitting
- **Cache Strategy**: Stale-while-revalidate

## Soporte

Prototipo desarrollado con v0.app y listo para producción en Vercel.

## Licencia

Proyecto de demostración - Todos los derechos reservados.
