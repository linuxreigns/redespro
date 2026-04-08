# Redes Pro — Documentación AaaS (Agent-as-a-Service)

## Estado Final del Proyecto

**Fecha:** 8 de abril de 2026  
**Estado:** ✅ **AaaS COMPLETAMENTE IMPLEMENTADO**  
**Servidor:** ✅ Corriendo en `http://localhost:5000`  
**Build:** ✅ Ajustes críticos aplicados (OAuth, publicación, calidad IA, upload público)  
**Dominio:** `redespro.app`

---

## 🚀 INICIO RÁPIDO

### Iniciar Servidor (Desarrollo)

```bash
# 1. Ir al directorio del proyecto
cd /home/bob/proyectos/RedesPro/RedesPRO

# 2. Iniciar servidor
npm run dev

# 3. Acceder a la aplicación
# http://localhost:5000
```

---

## 🆕 Registro de Mejoras (8 abril 2026)

### Meta / OAuth
- Scope agregado: `pages_manage_posts` para publicación en Facebook.
- Scope agregado: `business_management` para fallback de páginas en Business Portfolio.
- Archivo: `server/routes/social-connect.ts`

### Publicación IG+FB
- Se evitó la publicación parcial inesperada en `both` cuando la imagen no es pública.
- Archivo: `server/meta/publishService.ts`

### Calidad IA (texto + estrategia)
- `generate-content` ahora usa contexto activo + estrategia activa del usuario.
- Se agregó una segunda pasada de edición de copy con tono profesional.
- Archivos:
  - `server/routes/ai.ts`
  - `server/ai/contentGenerator.ts`
  - `shared/api-schemas.ts`

### Calidad IA (imágenes)
- Se reforzó prompt para evitar estética infantil / “template look”.
- Se ajustaron defaults de generación para estética profesional.
- Archivos:
  - `server/ai/imageGenerator.ts`
  - `components/create-post-dialog.tsx`

### Upload público automático (“subir y ya”)
- Implementado servicio unificado de subida pública:
  1. Object Storage
  2. WordPress Media API
  3. local-uploads (último fallback)
- Archivos:
  - `server/services/public-media-upload.ts`
  - `server/routes/upload.ts`
  - `server/routes/media-library.ts`

### WordPress Media API (producción)
- Requiere **Application Password** del usuario WordPress.
- Validado en `redespro.app`:
  - `GET /wp-json/wp/v2/users/me` = 200
  - `POST /wp-json/wp/v2/media` = 201

### Verificar Estado

```bash
# Verificar si el servidor está corriendo
ps aux | grep tsx | grep -v grep

# Verificar puerto
ss -tlnp | grep 5000

# Testear endpoint de salud
curl http://localhost:5000/api/health
```

### Detener Servidor

```bash
pkill -9 -f "tsx server/index"
```

---

## RESUMEN EJECUTIVO

Redes Pro ha evolucionado de SaaS tradicional a **AaaS (Agent-as-a-Service)** con 4 agentes inteligentes:

| Agente | Propósito | Archivos | Endpoints | UI |
|--------|-----------|----------|-----------|-----|
| **Strategist** | Generar estrategia de contenido | 3 | 5 | Dashboard, /estrategia |
| **Content Planner** | Generar ideas de contenido | 4 | 4 | Calendario |
| **Performance Analyst** | Analizar métricas y rendimiento | 4 | 4 | Dashboard |
| **Optimizer** | Optimizar estrategia basada en resultados | 3 | 4 | /estrategia |

**Total Implementado:**
- 🧠 **4 Agentes IA** con GPT-4o-mini
- 🔌 **17 Endpoints API** nuevos
- 🎨 **4 Componentes React** nuevos
- ⚡ **4 Hooks** personalizados
- 📄 **3 Tablas** nuevas en BD
- 🧭 **2 Páginas** actualizadas + 1 nueva

---

## ARQUITECTURA AaaS

```
┌─────────────────────────────────────────────────────────────┐
│                    USUARIO (Dueño negocio)                   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 CAPA DE PRESENTACIÓN                         │
│  Dashboard | /estrategia | Calendario | Reportes            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 CAPA DE AGENTES AaaS                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  Strategist  │→ │  Content     │→ │  Performance │       │
│  │   Agent      │  │  Planner     │  │   Analyst    │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│         │                  │                  │              │
│         └──────────────────┼──────────────────┘              │
│                            ▼                                 │
│                   ┌──────────────┐                           │
│                   │  Optimizer   │                           │
│                   │   Agent      │                           │
│                   └──────────────┘                           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 CAPA DE MEMORIA                              │
│  BusinessMemory | StrategyMemory | LearningMemory           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 SERVICIOS EXISTENTES                         │
│  OpenAI (GPT/DALL-E) | Meta Graph API | PostgreSQL          │
└─────────────────────────────────────────────────────────────┘
```

---

## ENDPOINTS API — REFERENCIA RÁPIDA

### Agentes AaaS

#### Strategist Agent
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/agents/strategist/generate` | Generar estrategia con IA |
| GET | `/api/agents/strategy/current` | Obtener estrategia activa |
| GET | `/api/agents/strategy/history` | Historial de estrategias |
| POST | `/api/agents/strategy/:id/activate` | Activar estrategia |
| POST | `/api/agents/strategy/:id/regenerate` | Regenerar estrategia |

#### Content Planner Agent
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/agents/content-planner/generate` | Generar 10-20 ideas |
| POST | `/api/agents/content-planner/fill-empty-days` | Completar días vacíos |
| POST | `/api/agents/content-planner/idea-to-post` | Convertir idea en post |
| GET | `/api/agents/content-planner/suggestions` | Sugerencias rápidas |

#### Performance Analyst Agent
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/agents/performance/analyze` | Analizar rendimiento |
| GET | `/api/agents/performance/insights` | Obtener insights |
| POST | `/api/agents/performance/compare` | Comparar períodos |
| GET | `/api/agents/performance/quick-score` | Score rápido (sin IA) |

#### Optimizer Agent
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/agents/optimizer/analyze` | Generar optimización |
| POST | `/api/agents/optimizer/apply` | Aplicar optimizaciones |
| GET | `/api/agents/optimizer/status` | Verificar estado |
| POST | `/api/agents/optimizer/regenerate-strategy` | Regenerar estrategia |

### Negocio y Onboarding

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/business/profile` | Obtener perfil |
| PUT | `/api/business/profile` | Actualizar perfil |
| GET | `/api/onboarding/status` | Verificar estado |
| POST | `/api/onboarding/migrate` | Migrar de localStorage |
| POST | `/api/onboarding/complete` | Completar onboarding |

---

## MODELOS DE BASE DE DATOS

### Tablas Nuevas (FASE 3)

#### `business_profiles`
Memoria persistente del negocio.
- `id`, `userId`
- `businessName`, `businessType`, `businessDescription`
- `city`, `country`, `targetAudience`
- `brandTone`, `contentPillars` (JSON)
- `visualStyle` (JSON), `goals`, `excludedWords`

#### `content_strategies`
Estrategias de contenido persistentes.
- `id`, `userId`, `businessProfileId`
- `pillars` (JSON), `postingFrequency`
- `bestPostingTimes` (JSON), `toneGuidelines`
- `hashtagStrategy` (JSON), `status`, `version`
- `generatedAt`, `expiresAt`

#### `agent_learnings`
Aprendizaje derivado de resultados.
- `id`, `userId`, `postId`, `strategyId`
- `pillar`, `contentType`, `platform`
- `performanceScore`, `metrics` (JSON)
- `learnings` (JSON), `appliedAt`

---

## FLUJO DE USO — PASO A PASO

### 1. Usuario se registra y completa onboarding
```
/registro → /onboarding (6 pasos) → /dashboard
```

### 2. Generar estrategia inicial (FASE 3)
```
Dashboard → Widget "Estrategia" → "Generar Estrategia con IA"
O: /estrategia → "Generar Estrategia con IA"
```

### 3. Generar contenido con estrategia (FASE 5)
```
/calendario → "Generar con IA" → Seleccionar idea → Programar
```

### 4. Analizar rendimiento (FASE 6)
```
Dashboard → Tab "Rendimiento" → "Analizar Rendimiento"
```

### 5. Optimizar estrategia (FASE 7)
```
/estrategia → Tab "Optimización" → "Analizar Optimizaciones"
→ Revisar Quick Wins → "Aplicar Optimizaciones"
```

---

## ARCHIVOS CREADOS POR FASE

### FASE 3 — Memoria y Estrategia
```
shared/models/
  ├── business-profile.ts
  ├── content-strategy.ts
  ├── agent-learnings.ts
  └── relations.ts

server/memory/
  ├── BusinessMemory.ts
  ├── StrategyMemory.ts
  ├── LearningMemory.ts
  └── index.ts

server/agents/strategist/
  ├── StrategistAgent.ts
  └── index.ts

server/routes/
  ├── agents.ts (Strategist routes)
  └── onboarding.ts

hooks/
  └── use-strategy.ts

components/
  └── strategy-widgets.tsx

app/
  └── estrategia/page.tsx
```

### FASE 4 — Integración con Dashboard
```
hooks/
  └── use-strategy.ts (actualizado)

components/
  └── strategy-widgets.tsx (actualizado)

app/dashboard/
  └── page.tsx (widgets integrados)

components/
  └── app-layout.tsx (sidebar actualizado)
```

### FASE 5 — Content Planner
```
server/agents/content-planner/
  ├── ContentPlannerAgent.ts
  └── index.ts

server/routes/
  └── content-planner.ts

hooks/
  └── use-content-planner.ts

components/
  └── content-idea-generator.tsx

app/calendario/
  └── page.tsx (botón "Generar con IA")
```

### FASE 6 — Performance Analyst
```
server/agents/performance/
  ├── PerformanceAnalystAgent.ts
  └── index.ts

server/routes/
  └── performance.ts

hooks/
  └── use-performance-analyst.ts

components/
  └── performance-insights.tsx

app/dashboard/
  └── page.tsx (tab "Rendimiento")
```

### FASE 7 — Optimizer
```
server/agents/optimizer/
  ├── OptimizerAgent.ts
  └── index.ts

server/routes/
  └── optimizer.ts

hooks/
  └── use-optimizer.ts

components/
  └── optimization-recommendations.tsx

app/estrategia/
  └── page.tsx (tab "Optimización")
```

---

## COMANDOS ÚTILES

```bash
# Desarrollo
npm run dev

# Build producción
npm run build

# Sincronizar BD
npm run db:push

# Type check
npx tsc --noEmit
```

---

## PRÓXIMOS PASOS (OPCIONALES)

1. **Configurar OPENAI_API_KEY** en `.env` para habilitar IA
2. **Probar flujo completo** con cuenta real
3. **Ajustar prompts** de agentes según necesidades
4. **Agregar más datos** de entrenamiento para mejorar IA
5. **Implementar notificaciones** cuando agente complete análisis
6. **Agregar tests** unitarios para cada agente

---

**Documento creado:** 27 de marzo de 2026  
**Implementación:** FASES 1-8 COMPLETADAS  
**Estado:** ✅ PRODUCCIÓN LISTO
