# WooCommerce Subscription Integration

## 📋 CONFIGURACIÓN

### 1. Variables de Entorno

Agrega en tu `.env`:

```env
WC_STORE_URL=https://tu-tienda.com
WC_CONSUMER_KEY=ck_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
WC_CONSUMER_SECRET=cs_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
WC_API_VERSION=wc/v3
```

### 2. Obtener Credenciales de WooCommerce

1. Ve a **WooCommerce > Settings > Advanced > REST API**
2. Click en **"Add key"**
3. Descripción: `Redes Pro API`
4. Usuario: Selecciona un usuario admin
5. Permisos: **Read/Write**
6. Copia **Consumer Key** y **Consumer Secret**

### 3. Configurar Productos de Suscripción

Necesitas tener WooCommerce Subscriptions instalado.

**Productos requeridos:**

| ID Producto | Nombre | Precio | Período | Plan Interno |
|-------------|--------|--------|---------|--------------|
| 3387 | Plan Starter Mensual | $49 | Mensual | `emprende` |
| 3389 | Plan Pro Mensual | $99 | Mensual | `pro` |
| 3390 | Plan Starter Anual | $490 | Anual | `emprende` |
| 3391 | Plan Pro Anual | $990 | Anual | `pro` |

**Para editar el mapeo:**
```typescript
// server/services/woocommerceService.ts
private getPlanFromProduct(productId: number): string {
  const PLAN_MAP: Record<number, string> = {
    3387: 'emprende',
    3389: 'pro',
    3390: 'emprende',
    3391: 'pro',
    // Agrega más según tus productos
  };
  return PLAN_MAP[productId] || 'emprende';
}
```

---

## 🔌 ENDPOINTS API

### GET `/api/subscription/me`

Obtiene la suscripción actual del usuario autenticado.

**Response:**
```json
{
  "subscription": {
    "id": "123",
    "wooSubscriptionId": "123",
    "wooCustomerId": "456",
    "plan": "pro",
    "status": "active",
    "billingCycle": "monthly",
    "currentPeriodStart": "2026-03-01T00:00:00.000Z",
    "currentPeriodEnd": "2026-04-01T00:00:00.000Z",
    "nextPaymentDate": "2026-04-01T00:00:00.000Z"
  },
  "plan": "pro",
  "status": "active",
  "billingCycle": "monthly"
}
```

**Sin suscripción:**
```json
{
  "subscription": null,
  "plan": "emprende",
  "status": "no_subscription",
  "message": "No tienes una suscripción activa. Usando plan EMPRENDE por defecto."
}
```

---

### GET `/api/subscription/plans`

Obtiene todos los planes disponibles desde WooCommerce.

**Response:**
```json
{
  "plans": [
    {
      "id": "3387",
      "name": "Plan Starter Mensual",
      "description": "Todo para empezar",
      "price": "49",
      "regularPrice": "49",
      "salePrice": "",
      "billingPeriod": "month",
      "billingInterval": 1,
      "trialLength": 14,
      "trialPeriod": "day",
      "inStock": true,
      "images": [...]
    }
  ]
}
```

---

### GET `/api/subscription/:id`

Obtiene una suscripción específica por ID de WooCommerce.

**Response:**
```json
{
  "id": "123",
  "wooSubscriptionId": "123",
  "wooCustomerId": "456",
  "plan": "pro",
  "status": "active",
  "billingCycle": "monthly",
  "currentPeriodStart": "2026-03-01T00:00:00.000Z",
  "currentPeriodEnd": "2026-04-01T00:00:00.000Z",
  "nextPaymentDate": "2026-04-01T00:00:00.000Z"
}
```

---

## 🔄 WEBHOOKS (Opcional)

Para sincronización automática, configura webhooks en WooCommerce:

1. Ve a **WooCommerce > Settings > Advanced > Webhooks**
2. Click en **"Add webhook"**
3. Configura:
   - **Name:** `Redes Pro Subscription Updated`
   - **Status:** Active
   - **Topic:** `Subscription Updated`
   - **Delivery URL:** `https://tu-redespro.com/api/webhooks/woocommerce`

**Eventos soportados:**
- `subscription_created`
- `subscription_updated`
- `subscription_cancelled`
- `subscription_expired`
- `subscription_renewed`

---

## 🧪 TESTING

### Probar conexión con WooCommerce

```bash
curl https://tu-tienda.com/wp-json/wc/v3/products/status/publish \
  -u ck_xxxx:cs_xxxx
```

### Probar endpoint de suscripciones

```bash
# Con usuario autenticado
curl http://localhost:5000/api/subscription/me \
  -H "Cookie: session=xxx"
```

---

## 🛠️ TROUBLESHOOTING

### Error: "WooCommerce not initialized"

**Causa:** Variables de entorno faltantes

**Solución:**
```env
WC_STORE_URL=https://tu-tienda.com
WC_CONSUMER_KEY=ck_xxxx
WC_CONSUMER_SECRET=cs_xxxx
```

### Error: "Consumer key is invalid"

**Causa:** Credenciales incorrectas

**Solución:**
1. Verifica que no haya espacios en las credenciales
2. Regenera las credenciales en WooCommerce
3. Asegúrate de que el usuario tenga permisos

### Error: "No suscripciones encontradas"

**Causa:** El usuario no tiene suscripciones activas

**Solución:** Esto es normal - el usuario usará el plan `emprende` por defecto.

---

## 📚 RECURSOS

- [WooCommerce REST API Docs](https://woocommerce.github.io/woocommerce-rest-api-docs/)
- [WooCommerce Subscriptions](https://woocommerce.com/products/woocommerce-subscriptions/)
- [WooCommerce REST API Package](https://www.npmjs.com/package/@woocommerce/woocommerce-rest-api)

---

**Actualizado:** 31 de marzo de 2026
