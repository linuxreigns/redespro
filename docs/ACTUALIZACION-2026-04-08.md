# Actualización Técnica — 8 de abril de 2026

## Resumen
Se cerraron bloques críticos de producto en 4 áreas:
1. Conexión Meta (OAuth y permisos).
2. Publicación IG/FB con manejo correcto de media.
3. Calidad profesional de contenido e imágenes IA.
4. Flujo de subida de imágenes “subir y ya” con URL pública automática.

---

## 1) Meta OAuth y permisos

### Cambios
- Se agregó `pages_manage_posts` en el flujo de scopes de conexión.
- Se agregó `business_management` para permitir fallback de assets administrados por Business Portfolio.

### Archivo
- `server/routes/social-connect.ts`

### Impacto
- Menos errores de “Missing Permission” al publicar.
- Mejor compatibilidad con páginas administradas por portfolio de negocio.

---

## 2) Publicación en ambas redes (IG + FB)

### Problema detectado
- Con media no pública, se producía un resultado parcial:
  - Facebook publicaba texto.
  - Instagram fallaba.

### Corrección
- En posts `platform=both` se evita fallback silencioso a texto-only.
- Si la media no cumple condiciones para Meta, se devuelve error consistente.

### Archivo
- `server/meta/publishService.ts`

---

## 3) Calidad IA (copy y estrategia)

### Cambios
- `/api/ai/generate-content` ahora inyecta:
  - contexto del perfil activo
  - estrategia activa del usuario (pilares, guías)
- Se agregó segunda pasada de edición (“editor senior”) para elevar calidad del copy.
- Se incluyó `city` en schema para no perder contexto geográfico.

### Archivos
- `server/routes/ai.ts`
- `server/ai/contentGenerator.ts`
- `shared/api-schemas.ts`

### Resultado esperado
- Menos contenido genérico.
- Mejor tono comercial y CTA más accionable.
- Mayor coherencia con estrategia activa.

---

## 4) Calidad IA de imágenes

### Cambios
- Endurecimiento de prompt para evitar resultado “infantil / clip-art / template básico”.
- Defaults de generación en flujo de post:
  - `style: professional`
  - `colorVibe: premium`
  - `mood: confiable`
  - sin overlay/logo por defecto

### Archivos
- `server/ai/imageGenerator.ts`
- `components/create-post-dialog.tsx`

---

## 5) Upload público automático (UX: “subir y ya”)

### Objetivo
Que el usuario no gestione URLs manuales y aun así Meta reciba media pública válida.

### Implementación
Nuevo servicio `uploadPublicMedia()` con estrategia:
1. Object Storage (`/objects/...`)
2. WordPress Media API (`https://.../wp-content/uploads/...`)
3. local-uploads (último fallback)

### Archivos
- `server/services/public-media-upload.ts` (nuevo)
- `server/routes/upload.ts`
- `server/routes/media-library.ts`

---

## 6) Integración WordPress Media API

### Variables de entorno
```env
WP_MEDIA_BASE_URL=https://redespro.app
WP_MEDIA_USERNAME=media@redespro.app
WP_MEDIA_PASSWORD="<application_password>"
```

### Validaciones realizadas
- `GET /wp-json/wp/v2/users/me` → `200`
- `POST /wp-json/wp/v2/media` → `201`

### Nota operativa
- Debe usarse **Application Password** de WordPress (no contraseña normal de login).

---

## 7) Archivos tocados en esta actualización

- `server/routes/social-connect.ts`
- `server/meta/publishService.ts`
- `shared/api-schemas.ts`
- `server/routes/ai.ts`
- `server/ai/contentGenerator.ts`
- `server/ai/imageGenerator.ts`
- `components/create-post-dialog.tsx`
- `server/services/public-media-upload.ts` (nuevo)
- `server/routes/upload.ts`
- `server/routes/media-library.ts`

---

## 8) Estado de compilación
- `npx tsc --noEmit` ✅ sin errores.

