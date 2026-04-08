# WooCommerce Product Configuration

## Product IDs para Planes Redes Pro

Configura estos productos en tu WooCommerce con los siguientes IDs:

### Plan EMPRENDE
| Producto | ID | Precio | Billing Cycle |
|----------|-----|--------|---------------|
| Emprende Mensual | `101` | $25 USD | Mensual |
| Emprende Anual | `102` | $250 USD | Anual (2 meses gratis) |

### Plan CRECE ⭐ (MÁS POPULAR)
| Producto | ID | Precio | Billing Cycle |
|----------|-----|--------|---------------|
| Crece Mensual | `103` | $50 USD | Mensual |
| Crece Anual | `104` | $500 USD | Anual (2 meses gratis) |

### Plan DOMINA
| Producto | ID | Precio | Billing Cycle |
|----------|-----|--------|---------------|
| Domina Mensual | `105` | $100 USD | Mensual |
| Domina Anual | `106` | $1000 USD | Anual (2 meses gratis) |

---

## Configuración en WooCommerce

### 1. Crear Productos

1. Ve a **WooCommerce > Productos > Añadir nuevo**
2. Configura cada producto como **Producto de Suscripción**
3. Usa los IDs especificados arriba (puedes usar un plugin como "Custom Product IDs" o importar vía CSV)

### 2. Configuración de Suscripción

Para cada producto:

**Emprende Mensual (ID: 101)**
- Precio: $25
- Billing Period: Month
- Interval: 1

**Emprende Anual (ID: 102)**
- Precio: $250
- Billing Period: Year
- Interval: 1

**Crece Mensual (ID: 103)**
- Precio: $50
- Billing Period: Month
- Interval: 1

**Crece Anual (ID: 104)**
- Precio: $500
- Billing Period: Year
- Interval: 1

**Domina Mensual (ID: 105)**
- Precio: $100
- Billing Period: Month
- Interval: 1

**Domina Anual (ID: 106)**
- Precio: $1000
- Billing Period: Year
- Interval: 1

### 3. Trial Gratuito

Configura en **WooCommerce > Ajustes > Productos > Suscripciones**:
- Trial Length: `14`
- Trial Period: `Days`

### 4. Webhooks

Configura los siguientes webhooks en **WooCommerce > Ajustes > Avanzado > Webhooks**:

| Evento | Topic | Delivery URL |
|--------|-------|--------------|
| Pedido creado | `order.created` | `https://redespro.app/api/webhooks/woocommerce` |
| Pedido actualizado | `order.updated` | `https://redespro.app/api/webhooks/woocommerce` |
| Pedido completado | `order.completed` | `https://redespro.app/api/webhooks/woocommerce` |

**Secret:** Configura el mismo valor que `WC_WEBHOOK_SECRET` en tu `.env`

---

## Variables de Entorno

En tu archivo `.env` o Vercel Environment Variables:

```env
# WooCommerce
WC_STORE_URL=https://redespro.app
WC_CONSUMER_KEY=ck_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
WC_CONSUMER_SECRET=cs_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
WC_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Frontend
NEXT_PUBLIC_WC_STORE_URL=https://redespro.app
```

---

## Verificación

Después de configurar:

1. **Test de compra:**
   - Ve a `/billing` en tu app
   - Selecciona un plan
   - Completa el checkout en WooCommerce
   - Verifica que el webhook se dispara (`/api/webhooks/woocommerce`)

2. **Verificar en base de datos:**
   ```sql
   SELECT * FROM woo_subscriptions ORDER BY created_at DESC LIMIT 5;
   ```

3. **Logs del servidor:**
   - Busca: `Created subscription` o `Updated subscription`
   - Verifica que el plan se asigna correctamente

---

## Notas

- Los IDs de producto (101-106) deben coincidir exactamente con los configurados en `shared/models/auth.ts`
- El webhook secret debe ser el mismo en WooCommerce y en tu `.env`
- Los webhooks deben estar **Activos** y usar **WooCommerce 3.2+**

---

**Actualizado:** 1 de abril de 2026
**Versión:** 1.0
