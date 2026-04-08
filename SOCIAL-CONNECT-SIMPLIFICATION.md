# Social Connect Simplification - Redes Pro

## Problema Original

Había **múltiples flujos duplicados** para conectar redes sociales:
- `/conectar-redes` → Usaba `network-setup` API
- `/configurar-redes` → Wizard complejo con `network-setup` API
- OAuth directo → `/api/auth/instagram/connect`
- Múltiples endpoints en diferentes archivos
- Ninguno funcionaba consistentemente

**Resultado:** Confusión, errores silenciosos, mala experiencia de usuario.

---

## Solución: Un Solo Flujo Simple

### ✅ Nuevo Endpoint Unificado

**Archivo:** `server/routes/social-connect.ts`

**Endpoints:**
```
GET  /api/social-connect/start?platform=instagram|facebook
GET  /api/social-connect/callback
GET  /api/social-connect/status
DELETE /api/social-connect/:platform
```

**Características:**
- **Un solo lugar** para todo el flujo OAuth
- **Manejo centralizado** de errores con mensajes amigables
- **Logging detallado** para debugging
- **Auto-refresh** de tokens (60 días)
- **CSRF protection** con state parameter

---

## Cambios Realizados

### 1. Backend

#### `server/routes/social-connect.ts` (NUEVO)
```typescript
// Todo el flujo OAuth en un solo archivo
- startConnection()     → Genera URL de OAuth
- handleCallback()      → Procesa callback de Facebook
- saveInstagramConnection() → Guarda en BD
- saveFacebookConnection()  → Guarda en BD
- getConnectionStatus() → Estado de conexiones
- disconnectSocial()    → Desconectar
```

#### `server/index.ts`
```typescript
// Registrado el nuevo endpoint
import { registerSocialConnectRoutes } from "./routes/social-connect";
registerSocialConnectRoutes(server);
```

### 2. Frontend

#### `/conectar-redes/page.tsx` (REESCRITO)
```typescript
// Página simplificada - solo botones
- handleConnect()    → Llama a /api/social-connect/start
- handleDisconnect() → Llama a /api/social-connect/:platform
- fetchConnections() → Llama a /api/social-connect/status
```

**UI:**
- 2 tarjetas (Instagram + Facebook)
- Botón "Conectar" o "Desconectar"
- Estado visible (conectado/expirado)
- Mensajes de ayuda claros

#### `/configurar-redes/page.tsx` (ACTUALIZADO)
```typescript
// Mantiene el wizard pero usa el mismo endpoint
- startSetup() → /api/social-connect/start
```

#### `hooks/use-network-setup.ts` (ACTUALIZADO)
```typescript
// Ahora usa /api/social-connect en lugar de /api/network-setup
- fetchStatus()       → GET /api/social-connect/status
- startSetup()        → GET /api/social-connect/start
- connectInstagram()  → GET /api/social-connect/start?platform=instagram
- verifyConnections() → GET /api/social-connect/status
```

---

## Flujo de Usuario (Simplificado)

### Conectar Instagram/Facebook

1. Usuario va a `/conectar-redes`
2. Hace clic en **"Conectar Instagram"** o **"Conectar Facebook"**
3. Se abre popup de Facebook OAuth
4. Usuario acepta permisos
5. Facebook redirige a `/api/social-connect/callback`
6. Backend:
   - Intercambia code por token
   - Obtiene token de larga duración (60 días)
   - Guarda en base de datos
   - Redirige a `/conectar-redes?success=instagram`
7. Frontend muestra toast de éxito

### Desconectar

1. Usuario hace clic en **"Desconectar"**
2. Confirma diálogo
3. Backend borra de la base de datos
4. Frontend actualiza UI

---

## Errores Comunes - Mensajes Amigables

| Error Técnico | Mensaje al Usuario |
|---------------|-------------------|
| `access_denied` | "No se otorgaron los permisos. Por favor acepta los permisos para conectar tu cuenta." |
| `pages_show_list` | "No se encontraron páginas de Facebook. Asegúrate de ser administrador de al menos una página." |
| `instagram_basic` | "No se encontró Instagram. Asegúrate de tener una cuenta profesional vinculada a Facebook." |
| `instagram_business_account` | "No hay Instagram Business vinculado a esta página de Facebook." |
| `redirect_uri_mismatch` | "Error de configuración. Contacta al soporte." |

---

## Logging para Debugging

El backend ahora muestra logs detallados:

```
[Social Connect] Starting instagram connection for user abc123
[Social Connect] Auth URL: https://facebook.com/...
[Social Connect] Callback received: { hasCode: true, hasState: true }
[Social Connect] Processing instagram connection
[Social Connect] Exchanging code for token...
[Social Connect] Got long-lived token, expires in: 5184000 seconds
[Instagram] Fetching pages with Instagram...
[Instagram] Found: mi_negocio ID: 17841400000000000
[Instagram] Connection saved for user: abc123
```

**Para ver errores:**
```
[Social Connect] Error: <mensaje exacto>
[Social Connect] Response data: <respuesta completa de Meta API>
```

---

## Requisitos Previstos

### Meta App Configuration

**Redirect URI:** `http://localhost:5000/api/social-connect/callback`

**Scopes Instagram:**
```
public_profile,instagram_basic,instagram_content_publish,
instagram_manage_insights,pages_show_list,pages_read_engagement
```

**Scopes Facebook:**
```
public_profile,pages_show_list,pages_read_engagement
```

### Base de Datos

Tabla `social_connections` (ya existe):
```sql
- id
- user_id
- platform (instagram|facebook)
- platform_user_id
- platform_username
- access_token (encriptado)
- access_token_expires_at
- page_id
- page_name
- page_access_token (encriptado)
- metadata (JSON)
```

---

## Testing

### 1. Resetear Conexión Existente

```bash
# Opción A: Desde la UI
Ir a /conectar-redes → Click "Desconectar"

# Opción B: SQL
psql -d redespro -c "DELETE FROM social_connections WHERE user_id = 'TU_USER_ID';"

# Opción C: API
curl -X DELETE http://localhost:5000/api/social-connect/instagram \
  -H "Cookie: session=..." \
  -H "x-csrf-token: ..."
```

### 2. Conectar

```
1. Ir a /conectar-redes
2. Click "Conectar Instagram"
3. Aceptar permisos en Facebook
4. Verificar éxito en UI
5. Ver logs en terminal del servidor
```

### 3. Verificar en BD

```sql
SELECT 
  platform,
  platform_username,
  page_name,
  access_token_expires_at,
  connected_at
FROM social_connections
WHERE user_id = 'TU_USER_ID';
```

---

## Migración desde Código Viejo

### Endpoints Obsoletos (NO USAR)

```
❌ /api/auth/instagram/connect
❌ /api/auth/facebook/connect
❌ /api/network-setup/start
❌ /api/network-setup/connect-instagram
```

### Endpoints Nuevos (USAR ESTOS)

```
✅ /api/social-connect/start?platform=instagram
✅ /api/social-connect/status
✅ /api/social-connect/:platform (DELETE)
```

### Archivos Obsoletos (PARA ELIMINAR)

```
- server/routes/network-setup.ts (ya no se usa)
- server/agents/network-setup/index.ts (ya no se usa)
```

---

## Beneficios de la Simplificación

| Antes | Ahora |
|-------|-------|
| 3 flujos diferentes | 1 solo flujo |
| Múltiples endpoints | 4 endpoints unificados |
| Errores silenciosos | Logging detallado |
| Mensajes crípticos | Mensajes amigables |
| Wizard complejo | Botones simples |
| Duplicación de código | Código centralizado |

---

## Próximos Pasos (Opcional)

1. **Auto-refresh de tokens** - Refresh automático antes de expirar
2. **Multi-cuenta** - Soporte para múltiples Instagram/Facebook
3. **Re-connect flow** - Flujo especial para tokens expirados
4. **Status page** - Página de estado de conexiones con health check

---

**Fecha:** 1 de abril de 2026  
**Estado:** ✅ IMPLEMENTADO  
**Archivos creados:** 1 (`server/routes/social-connect.ts`)  
**Archivos modificados:** 4 (`server/index.ts`, `app/conectar-redes/page.tsx`, `app/configurar-redes/page.tsx`, `hooks/use-network-setup.ts`)
