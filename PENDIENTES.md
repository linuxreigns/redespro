# Redes Pro — Tareas Pendientes

**Fecha:** 1 de abril de 2026  
**Estado Actual:** ✅ Desarrollo en pausa — Buscando documentación de redes sociales

---

## 📊 ESTADO ACTUAL DEL PROYECTO

### ✅ Completado (FASE 9)
- [x] Sistema de suscripciones (3 planes: EMPRENDE/CRECE/DOMINA)
- [x] Integración con WooCommerce
- [x] Feature gating por plan
- [x] Límites de uso por plan
- [x] Agentes AaaS (4 agentes IA)
- [x] Documentación completa
- [x] Manual de migración a WordPress

### ⚠️ Pendiente de Fix
- [ ] Build de producción (bug Next.js 16 con global-error)
  - **Workaround:** Usar `npm run dev` con PM2 en producción

---

## 🔴 PRIORIDAD ALTA — Integración con Redes Sociales

### Meta (Instagram/Facebook) — PARCIALMENTE IMPLEMENTADO

**Lo que existe:**
- [x] `server/meta/oauthHandler.ts` — Flujo OAuth
- [x] `server/meta/insightsService.ts` — Obtener métricas
- [x] `server/meta/publishService.ts` — Publicar posts
- [x] `server/meta/tokenRefreshService.ts` — Refresh de tokens

**Lo que falta:**
- [ ] **Documentación específica de endpoints** — ¿Qué endpoints exactos necesitamos?
- [ ] **Permisos de Meta App** — ¿Qué permisos solicitar?
- [ ] **Review de Meta** — Proceso de aprobación de app
- [ ] **Casos de uso específicos** — ¿Qué queremos hacer exactamente?
  - [ ] Publicar posts en Instagram Feed
  - [ ] Publicar posts en Instagram Stories
  - [ ] Publicar en Facebook Page
  - [ ] Obtener insights (métricas)
  - [ ] Responder comentarios
  - [ ] Programar posts
  - [ ] Subir reels

**Documentación necesaria:**
- Libro o guía de Meta Graph API v21.0
- Ejemplos de código para cada caso de uso
- Rate limits y mejores prácticas

---

### Otras Redes Sociales — NO IMPLEMENTADO

**Twitter/X API:**
- [ ] Autenticación OAuth 2.0
- [ ] Publicar tweets
- [ ] Obtener analytics
- [ ] Programar tweets
- [ ] Responder menciones

**LinkedIn API:**
- [ ] Autenticación OAuth 2.0
- [ ] Publicar en company page
- [ ] Publicar en perfil personal
- [ ] Obtener analytics
- [ ] Gestionar comentarios

**TikTok API:**
- [ ] Autenticación OAuth
- [ ] Subir videos
- [ ] Obtener analytics
- [ ] Gestionar comentarios

**Pinterest API:**
- [ ] Autenticación OAuth
- [ ] Crear pins
- [ ] Gestionar boards
- [ ] Obtener analytics

**YouTube Data API:**
- [ ] Autenticación OAuth
- [ ] Subir videos
- [ ] Gestionar playlist
- [ ] Obtener analytics
- [ ] Responder comentarios

---

## 🟡 PRIORIDAD MEDIA — Features Pendientes (AaaS-FEATURES-PLAN.md)

### 1. Sistema de Notificaciones 📬
**Archivos existentes:** `server/services/notificationService.ts`, `hooks/use-notifications.ts`

**Pendiente:**
- [ ] Notificaciones push en la app
- [ ] Emails automatizados (Resend)
  - [ ] Recordatorio de posts programados
  - [ ] Resumen semanal de rendimiento
  - [ ] Alertas de estrategia optimizada
  - [ ] Bienvenida y onboarding
- [ ] Centro de notificaciones en UI
- [ ] Preferencias de notificación

### 2. Gestión de Campañas 🎯
**Archivos a crear:** `shared/models/campaigns.ts`, `app/campanas/page.tsx`

**Pendiente:**
- [ ] Crear campañas con objetivo
- [ ] Duración de campaña (fecha inicio/fin)
- [ ] Posts vinculados a campañas
- [ ] Métricas por campaña
- [ ] Reportes de campaña
- [ ] Plantillas de campañas predefinidas

### 3. Biblioteca de Contenido / Media Manager 📁
**Archivos existentes:** `server/routes/media-library.ts` (parcial)

**Pendiente:**
- [ ] Subida múltiple de archivos
- [ ] Organización por carpetas/colecciones
- [ ] Búsqueda y filtrado de archivos
- [ ] Vista previa de imágenes/videos
- [ ] Edición básica (crop, resize)
- [ ] IA para taggear automáticamente las imágenes

### 4. Automatización de Publicación ⏰
**Archivos a crear:** `server/services/autoPublishService.ts`

**Pendiente:**
- [ ] Auto-publish desde ideas del Content Planner
- [ ] Publicación en cascada (mismo contenido, diferentes horarios)
- [ ] Cross-posting automático (IG → FB)
- [ ] Reintentos automáticos si falla publicación
- [ ] Cola de publicación con prioridades
- [ ] Programación inteligente basada en mejores horarios

### 5. Plantillas de Contenido 📝
**Archivos a crear:** `shared/models/templates.ts`, `app/plantillas/page.tsx`

**Pendiente:**
- [ ] Plantillas de captions por tipo de post
- [ ] Plantillas de respuestas a comentarios
- [ ] Plantillas de historias destacadas
- [ ] Plantillas de campañas especiales (navidad, black friday, etc.)
- [ ] Plantillas personalizables por usuario
- [ ] Biblioteca de plantillas compartidas

### 6. Calendario Editorial Avanzado 📅
**Archivos existentes:** `app/calendario/page.tsx` (vista semanal)

**Pendiente:**
- [ ] Vista mensual
- [ ] Vista trimestral (plan DOMINA)
- [ ] Drag-and-drop scheduling
- [ ] Filtros por plataforma, campaña, pilar
- [ ] Vista de contenido publicado vs programado

### 7. Gestión de Comentarios 💬
**Archivos a crear:** `server/routes/comments.ts`, `app/interacciones/page.tsx`

**Pendiente:**
- [ ] Inbox unificado de comentarios (IG + FB)
- [ ] Responder desde la plataforma
- [ ] Auto-respuestas con IA
- [ ] Análisis de sentimiento
- [ ] Marcar como leído/no leído
- [ ] Filtrar por palabras clave

### 8. Análisis de Competencia 🔍
**Archivos a crear:** `shared/models/competitors.ts`, `app/competencia/page.tsx`

**Pendiente:**
- [ ] Agregar cuentas de competencia a monitorear
- [ ] Comparar métricas vs competencia
- [ ] Alertas de nuevas estrategias de competencia
- [ ] Benchmark de industria
- [ ] Insights de qué funciona para otros

### 9. Hashtag Manager #️⃣
**Archivos a crear:** `server/routes/hashtags.ts`, `app/hashtags/page.tsx`

**Pendiente:**
- [ ] Generador de hashtags por tema
- [ ] Grupos de hashtags guardados
- [ ] Análisis de rendimiento de hashtags
- [ ] Hashtags trending por industria
- [ ] Rotación automática de hashtags
- [ ] Evitar hashtags baneados

### 10. Colaboraciones y Equipo 👥
**Archivos existentes:** Límites en `plan-config.ts` (multi-user)

**Pendiente:**
- [ ] Invitar miembros al equipo
- [ ] Roles y permisos (admin, editor, viewer)
- [ ] Asignar tareas a miembros
- [ ] Aprobación de posts antes de publicar
- [ ] Historial de cambios por usuario
- [ ] Chat interno por post/campaña

---

## 🟢 PRIORIDAD BAJA — Mejoras Opcionales

### 11. Modo Prueba / Sandbox 🧪
**Pendiente:**
- [ ] Crear entorno de pruebas
- [ ] Publicar en modo "solo interno"
- [ ] Vista previa antes de publicar
- [ ] Aprobación de cliente (para agencias)

### 12. Integración con E-commerce 🛒
**Pendiente:**
- [ ] Conectar catálogo de productos
- [ ] Posts con tags de productos
- [ ] Tracking de ventas desde redes
- [ ] Posts automáticos de productos en oferta
- [ ] UGC (User Generated Content) con productos
- [ ] Reporte de ROI por producto

### 13. Reportes Personalizados 📊
**Pendiente:**
- [ ] Builder de reportes personalizados
- [ ] Exportar a PDF/Excel
- [ ] Programar envío automático por email
- [ ] White-label (quitar marca Redes Pro)
- [ ] Comparativas YoY, MoM

### 14. IA Avanzada 🤖
**Pendiente:**
- [ ] GPT-4V para análisis de imágenes
- [ ] Detección automática de mejores horarios
- [ ] Predicción de rendimiento de posts
- [ ] Generación de variaciones de contenido
- [ ] Auto-respuesta a DMs con IA

### 15. Mobile App 📱
**Pendiente:**
- [ ] App iOS (React Native o Swift)
- [ ] App Android (React Native o Kotlin)
- [ ] Notificaciones push
- [ ] Publicación rápida desde móvil
- [ ] Analytics en tiempo real

---

## 📋 BUGS CONOCIDOS

### Bug #1: Build de Producción Falla
**Estado:** ⚠️ Pendiente de fix de Next.js  
**Workaround:** Usar `npm run dev` con PM2  
**Impacto:** Bajo (desarrollo funciona perfecto)  
**Archivo:** `app/global-error.tsx`

### Bug #2: Hook usePlanFeatures Muestra Error
**Estado:** ✅ CORREGIDO (1 de abril 2026)  
**Fix:** Manejar casos 401 silenciosamente  
**Archivo:** `hooks/use-plan-features.ts`

---

## 📝 NOTAS TÉCNICAS

### Archivos que Necesitan Revisión
| Archivo | Razón |
|---------|-------|
| `app/biblioteca/page.tsx` | Agregar `export const dynamic` |
| `server/meta/oauthHandler.ts` | Revisar con documentación de Meta |
| `server/meta/insightsService.ts` | Revisar endpoints exactos |
| `server/meta/publishService.ts` | Revisar casos de uso |

### Dependencias por Actualizar
```bash
# Verificar versiones
npm outdated

# Actualizar baseline-browser-mapping (aviso en build)
npm i baseline-browser-mapping@latest -D
```

### Deuda Técnica
- [ ] Tests unitarios (0% coverage)
- [ ] Tests E2E (0% coverage)
- [ ] Documentación de API (OpenAPI/Swagger)
- [ ] Logging estructurado (Winston/Pino)
- [ ] Monitoreo (Sentry, LogRocket)

---

## 🎯 PRÓXIMOS PASOS INMEDIATOS

### Cuando Regreses con Documentación de Redes Sociales

1. **Revisar documentación de Meta Graph API**
   - Identificar endpoints necesarios
   - Verificar permisos requeridos
   - Revisar rate limits

2. **Actualizar `server/meta/`**
   - Corregir OAuth si es necesario
   - Actualizar endpoints de insights
   - Mejorar publishService

3. **Testear integración**
   - Conectar cuenta de prueba
   - Publicar post de prueba
   - Obtener métricas de prueba

4. **Documentar en AGENTS.md**
   - Actualizar sección de Meta API
   - Agregar ejemplos de uso
   - Documentar troubleshooting

### Si Decides Continuar con Otras Features

**Recomendado:**
1. Sistema de Notificaciones (ya hay archivos base)
2. Gestión de Campañas (alto valor para usuarios)
3. Media Library (complementa publicación)

**Orden sugerido:**
```
Notificaciones → Campañas → Media Library → Auto-Publish → Calendario Avanzado
```

---

## 📞 CONTACTOS Y RECURSOS

### Documentación Oficial
- **Meta Graph API:** https://developers.facebook.com/docs/graph-api
- **Instagram API:** https://developers.facebook.com/docs/instagram-api
- **Twitter API:** https://developer.twitter.com/en/docs
- **LinkedIn API:** https://learn.microsoft.com/en-us/linkedin/
- **TikTok API:** https://developers.tiktok.com/
- **Pinterest API:** https://developers.pinterest.com/
- **YouTube API:** https://developers.google.com/youtube

### Libros Recomendados (Buscar)
- "Mastering the Meta Graph API" (O'Reilly)
- "Social Media API Integration" (Packt)
- "Building Social Media Applications" (Apress)

### Comunidades
- Stack Overflow (tag: meta-graph-api)
- Reddit r/webdev
- Discord de Next.js
- Facebook Developers Group

---

## ✅ CHECKLIST DE RETORNO

Cuando regreses, verificar:

- [ ] Servidor corriendo (`npm run dev`)
- [ ] Base de datos conectada
- [ ] Documentación de redes sociales encontrada
- [ ] Decidir qué feature continuar
- [ ] Actualizar este archivo con nuevo progreso

---

**Última Actualización:** 1 de abril de 2026, 15:35  
**Próxima Actualización:** Cuando regreses con documentación  
**Estado:** ⏸️ **PAUSA — Buscando documentación de redes sociales**
