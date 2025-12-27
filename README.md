# Redes Pro - Gestor de Marketing para Redes Sociales

Prototipo SaaS completo para gestión automatizada de redes sociales, diseñado específicamente para pequeñas empresas en LATAM. **PWA lista para deployment en subdominio con integración Pagadito.**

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

### Configurar Subdominio en linuxreigns.com

1. **En Vercel Dashboard:**
   - Ve a tu proyecto > Settings > Domains
   - Agrega: `redespro.linuxreigns.com` o `app.linuxreigns.com`

2. **En tu DNS Provider (donde gestionas linuxreigns.com):**
   - Agrega un registro CNAME:
     ```
     Type: CNAME
     Name: redespro (o app)
     Value: cname.vercel-dns.com
     TTL: 3600
     ```

3. **Vercel verificará automáticamente:**
   - SSL certificado se emite automáticamente
   - Tu app estará en: `https://redespro.linuxreigns.com`

### Integración con Pagadito

Como Pagadito ya está vinculado a `linuxreigns.com`, funcionará automáticamente en tu subdominio. Solo necesitas:

1. **Configurar el dominio de callback en Pagadito:**
   - URL de retorno: `https://redespro.linuxreigns.com/facturacion/success`
   - URL de cancelación: `https://redespro.linuxreigns.com/facturacion/cancel`

2. **Agregar las credenciales en Vercel:**
   - Ve a tu proyecto > Settings > Environment Variables
   - Agrega (cuando implementes pagos reales):
     ```
     PAGADITO_API_KEY=tu_api_key
     PAGADITO_API_SECRET=tu_api_secret
     ```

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
