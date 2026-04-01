# FASE 9.3: UI DE BILLING — COMPLETADO ✅

**Fecha:** 31 de marzo de 2026  
**Estado:** ✅ **COMPLETADO**

---

## 📦 ARCHIVOS CREADOS

### Páginas
| Archivo | Propósito |
|---------|-----------|
| `app/billing/page.tsx` | Página principal de billing con planes y comparación |

### Componentes
| Archivo | Propósito |
|---------|-----------|
| `components/plan-cards.tsx` | Cards de planes con toggle anual/mensual |
| `components/plan-comparison-table.tsx` | Tabla comparativa detallada |

### Backend
| Archivo | Propósito |
|---------|-----------|
| `server/routes/webhooks-woocommerce.ts` | Webhook handler para eventos de WooCommerce |
| `server/index.ts` | Registro de rutas de webhooks |

---

## 🌐 PÁGINA /billing

### Características

**Pestañas:**
- **Planes** — Cards de planes con toggle anual/mensual
- **Comparar** — Tabla comparativa completa de features

**Funcionalidades:**
- Toggle anual/mensual (ahorra 2 meses)
- Badge "MÁS POPULAR" en plan CRECE
- Highlight del plan actual
- Redirección a WooCommerce para checkout
- FAQ section
- Contacto de ventas para enterprise

---

## 🎨 COMPONENTES

### PlanCards

```typescript
import { PlanCards } from "@/components/plan-cards";

<PlanCards
  currentPlan="emprende"
  onSelectPlan={(plan) => {
    // Redirigir a WooCommerce
    window.open(`${wooUrl}/producto/${productId}`, '_blank');
  }}
  annual={false}
  onToggleAnnual={setAnnual}
/>
```

**Features:**
- 3 cards (EMPRENDE, CRECE, DOMINA)
- Toggle anual/mensual
- Badge "MÁS POPULAR"
- Highlight del plan actual
- Lista de features por plan
- Botón de acción contextual

### PlanComparisonTable

```typescript
import { PlanComparisonTable } from "@/components/plan-comparison-table";

<PlanComparisonTable currentPlan="crece" />
```

**Features:**
- Tabla completa con 25+ features
- Categorías (Límites, Características, Reportes, etc.)
- Highlight del plan actual
- Check/X para features booleanos
- Valores personalizados para límites

---

## 🔌 WEBHOOK HANDLER

### Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/webhooks/woocommerce` | Webhook principal |
| GET | `/api/webhooks/woocommerce/test` | Test endpoint |

### Eventos Soportados

| Evento | Descripción |
|--------|-------------|
| `subscription_created` | Nueva suscripción |
| `subscription_updated` | Actualización de suscripción |
| `subscription_cancelled` | Cancelación |
| `subscription_expired` | Expiración |
| `subscription_renewed` | Renovación |
| `subscription_switched` | Cambio de plan |

### Configuración en WooCommerce

1. Ve a **WooCommerce > Settings > Advanced > Webhooks**
2. Click en **"Add webhook"**
3. Configura:

```
Name: Redes Pro Subscription Updates
Status: Active
Topic: Subscription Updated
Delivery URL: https://tu-redespro.com/api/webhooks/woocommerce
Secret: [genera uno seguro]
```

4. Copia el **Secret** y agrégalo a tu `.env`:

```env
WC_WEBHOOK_SECRET=tu_secreto_aqui
```

---

## 🔗 INTEGRACIÓN CON WOOCOMMERCE

### Checkout Flow

1. Usuario en `/billing` selecciona plan
2. Click en "Comenzar Prueba Gratuita"
3. Redirige a WooCommerce: `https://tu-tienda.com/producto/{id}`
4. Usuario completa checkout en WooCommerce
5. WooCommerce envía webhook `subscription_created`
6. Nuestro sistema procesa el webhook
7. Usuario tiene acceso al plan

### Mapeo de Productos

```typescript
// server/routes/webhooks-woocommerce.ts
function getPlanFromProduct(productId: number): string {
  const PLAN_MAP: Record<number, string> = {
    3387: 'emprende', // Starter Mensual ($49)
    3389: 'crece',    // Pro Mensual ($99)
    3390: 'emprende', // Starter Anual ($490)
    3391: 'crece',    // Pro Anual ($990)
  };
  return PLAN_MAP[productId] || 'emprende';
}
```

**Actualiza los IDs según tus productos de WooCommerce.**

---

## 🧪 TESTING

### Test Webhook Endpoint

```bash
curl http://localhost:5000/api/webhooks/woocommerce/test
```

**Response:**
```json
{
  "status": "ok",
  "message": "WooCommerce webhook endpoint is working",
  "timestamp": "2026-03-31T00:00:00.000Z"
}
```

### Test Plan Cards

```bash
# Visitar página de billing
curl http://localhost:5000/billing
```

### Test Subscription API

```bash
# Con usuario autenticado
curl http://localhost:5000/api/subscription/me \
  -H "Cookie: session=xxx"
```

---

## 📊 FLUJO DE USUARIO

### Upgrade de Plan

```
1. /billing → Usuario ve planes
2. Click en "Comenzar Prueba" → WooCommerce checkout
3. Completa pago → WooCommerce crea suscripción
4. Webhook → Nuestro sistema actualiza estado
5. Usuario recarga → Ve nuevo plan activo
```

### Cancelación

```
1. Usuario cancela en WooCommerce
2. Webhook `subscription_cancelled` → Nuestro sistema
3. Plan permanece activo hasta fin de período
4. Después de expirar → Vuelve a EMPRENDE por defecto
```

---

## ✅ CHECKLIST DE IMPLEMENTACIÓN

- [x] Página `/billing` con tabs
- [x] Componente `PlanCards` con toggle anual
- [x] Componente `PlanComparisonTable`
- [x] Webhook handler para WooCommerce
- [x] Registro de rutas en server/index.ts
- [x] Integración con API de suscripciones
- [x] FAQ section
- [x] Contacto de ventas

---

## 🚀 PRÓXIMOS PASOS (FASE 9.4)

1. **Dashboard por Plan** — Widgets específicos por plan
2. **Usage Tracking Middleware** — Trackear uso en tiempo real
3. **Email Notifications** — Emails de upgrade/cancelación
4. **Analytics Dashboard** — Métricas de conversión de planes

---

## 📝 NOTAS IMPORTANTES

### Variables de Entorno Requeridas

```env
# WooCommerce
WC_STORE_URL=https://tu-tienda.com
WC_CONSUMER_KEY=ck_xxxx
WC_CONSUMER_SECRET=cs_xxxx
WC_WEBHOOK_SECRET=xxxx

# Para el frontend (Next.js)
NEXT_PUBLIC_WC_STORE_URL=https://tu-tienda.com
```

### Productos de WooCommerce Requeridos

| ID | Nombre | Precio | Período | Plan |
|----|--------|--------|---------|------|
| 3387 | Plan Starter Mensual | $49 | Mensual | emprende |
| 3389 | Plan Pro Mensual | $99 | Mensual | crece |
| 3390 | Plan Starter Anual | $490 | Anual | emprende |
| 3391 | Plan Pro Anual | $990 | Anual | crece |

### URLs de Redirección

Actualiza las URLs en `app/billing/page.tsx`:

```typescript
const handleSelectPlan = (plan: PlanName) => {
  const wooUrl = process.env.NEXT_PUBLIC_WC_STORE_URL || 'https://tu-tienda.com';
  const productIds: Record<PlanName, number> = {
    emprende: annual ? 3390 : 3387,
    crece: annual ? 3391 : 3389,
    domina: annual ? 3391 : 3389, // Ajustar según tengas productos DOMINA
  };
  
  const productId = productIds[plan];
  window.open(`${wooUrl}/producto/${productId}`, '_blank');
};
```

---

**Documentación creada:** 31 de marzo de 2026  
**Próxima actualización:** Después de FASE 9.4 (Dashboard por Plan)
