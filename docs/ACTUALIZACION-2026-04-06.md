# Actualización Técnica — 6 Abril 2026

Este documento resume los cambios aplicados recientemente en Redes Pro para estabilizar conexión social, publicación y biblioteca de contenido.

## 1) Publicación Social

### Cambios
- Se robusteció `server/meta/publishService.ts`.
- Se normalizaron errores de Meta a mensajes cortos y accionables.
- Se implementó fallback de Facebook a publicación de texto cuando la imagen no tiene URL pública válida.
- Se mejoró manejo de publicación parcial en posts `both`.

### Resultado
- El sistema ya no “cae” por completo cuando solo una plataforma falla.
- El usuario recibe mensajes claros sobre permisos o URL no pública.

## 2) Creación de Posts y Validación

### Cambios
- Se actualizaron esquemas en `shared/api-schemas.ts` para aceptar rutas reales del sistema:
  - `/local-uploads/...`
  - `/objects/...`
- `scheduledAt` ahora acepta formato `datetime-local` del navegador.

### Resultado
- Se eliminó el `400` en `/api/posts` por validación demasiado estricta.

## 3) Upload y Biblioteca en Entorno sin Bucket

### Cambios
- Se removió fallback base64 para upload en:
  - `server/routes/upload.ts`
  - `server/routes/media-library.ts`
- Se reemplazó por almacenamiento local en disco:
  - `local-uploads/<userId>/...`
- Se expuso `local-uploads` como ruta estática en `server/index.ts`.
- Se incrementó límite de `express.json` para evitar errores de tamaño de payload.

### Resultado
- Se resolvió `PayloadTooLargeError`.
- Las URLs de media son cortas y persistentes en local.

## 4) UX del Calendario / Crear Post

### Cambios
- En `components/create-post-dialog.tsx`:
  - detección de media no pública/local.
  - si plataforma es `both`, ajuste automático a `facebook`.
  - si plataforma es solo `instagram`, bloqueo preventivo con mensaje claro.

### Resultado
- Se evita repetir intentos fallidos de Instagram en local por URL no pública.

## 5) Diagnóstico Operativo

### Cambios
- Logs temporales añadidos en:
  - `server/routes/posts.ts`
  - `server/meta/publishService.ts`
  - `server/middleware/auth.ts`
  - `server/auth/emailPasswordAuth.ts`
  - `server/index.ts` (`/api/posts` middleware trace)

### Resultado
- Trazabilidad completa para diferenciar:
  - bloqueo UI,
  - bloqueo CSRF/Auth,
  - validación schema,
  - error de permisos Meta.

## 6) Dependencia Externa Pendiente

Para publicar en Facebook en perfiles afectados, sigue siendo necesario que el token tenga:
- `pages_manage_posts`
- permisos de página aceptados al reautorizar.

Acción recomendada:
1. Desconectar Facebook en `/conectar-redes`.
2. Reautorizar aceptando todos los permisos.
3. Confirmar rol admin/full control de la página en Meta Business.

