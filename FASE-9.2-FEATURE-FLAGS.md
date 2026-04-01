# FASE 9.2: FEATURE FLAGS Y CONFIG — COMPLETADO ✅

**Fecha:** 31 de marzo de 2026  
**Estado:** ✅ **COMPLETADO**

---

## 📦 ARCHIVOS CREADOS

### Configuración
| Archivo | Propósito |
|---------|-----------|
| `lib/plan-config.ts` | Configuración centralizada de planes y features |

### Hooks
| Archivo | Propósito |
|---------|-----------|
| `hooks/use-plan-features.ts` | Hook React para verificar features y límites |

### Componentes
| Archivo | Propósito |
|---------|-----------|
| `components/feature-gate.tsx` | Componente para gating de features |
| `components/upgrade-prompt.tsx` | Modal/banner de upgrade |
| `components/usage-meter.tsx` | Medidor de uso con alertas |
| `components/ui/progress.tsx` | Actualizado con `indicatorClassName` |

---

## 🔌 HOOK: usePlanFeatures

### Uso Básico

```typescript
import { usePlanFeatures } from "@/hooks/use-plan-features";

function MyComponent() {
  const {
    // Data
    subscription,
    usage,
    planConfig,
    planName,
    isLoading,
    
    // Feature checks
    canAccess,
    canUseWithLimit,
    
    // Upgrade helpers
    nextPlan,
    getUpgradeUrl,
    getFeatureDisplayName,
    
    // Actions
    refresh,
  } = usePlanFeatures();
  
  // Check if feature is enabled
  if (!canAccess('multiBrand')) {
    return <UpgradePrompt feature="multiBrand" />;
  }
  
  // Check usage limit
  const postsLimit = canUseWithLimit('maxPostsPerMonth');
  if (!postsLimit.allowed) {
    return <UsageAlert limitKey="maxPostsPerMonth" />;
  }
  
  return <MultiBrandSelector />;
}
```

### Features Disponibles

```typescript
// Multi-tenancy
canAccess('multiBrand')
canAccess('multiUser')
canAccess('multiAccount')

// IA
canAccess('aiCaptions')
canAccess('aiImages')
canAccess('aiAssistant')
canAccess('aiImageAnalysis')

// Content
canAccess('calendarView') // 'weekly' | 'monthly' | 'quarterly'
canAccess('advancedScheduling')

// Analytics
canAccess('advancedReports')
canAccess('whiteLabelReports')
canAccess('benchmark')

// Collaboration
canAccess('teamManagement')
canAccess('advancedRoles')

// Integrations
canAccess('apiAccess')
canAccess('webhooks')
```

### Límites Disponibles

```typescript
canUseWithLimit('maxPostsPerMonth')
canUseWithLimit('aiCaptionsPerMonth')
canUseWithLimit('aiImagesPerMonth')
canUseWithLimit('maxBrands')
canUseWithLimit('maxUsers')
canUseWithLimit('maxSocialAccounts')
canUseWithLimit('libraryFiles')
```

**Retorna:**
```typescript
{
  allowed: boolean;
  current: number;
  limit: number | null;
  percentage: number;
}
```

---

## 🎨 COMPONENTES

### FeatureGate

```typescript
import { FeatureGate } from "@/components/feature-gate";

// Simple
<FeatureGate feature="multiBrand">
  <MultiBrandSelector />
</FeatureGate>

// Con límite de uso
<FeatureGate feature="aiImages" limitKey="aiImagesPerMonth">
  <GenerateImageButton />
</FeatureGate>

// Con fallback
<FeatureGate feature="advancedReports" fallback={<BasicReports />}>
  <AdvancedReports />
</FeatureGate>

// Con modo modal
<FeatureGate feature="whiteLabelReports" mode="modal">
  <WhiteLabelExport />
</FeatureGate>
```

### UpgradePrompt

```typescript
import { UpgradePrompt } from "@/components/upgrade-prompt";

// Inline (default)
<UpgradePrompt feature="multiBrand" />

// Modal
<UpgradePrompt feature="multiBrand" mode="modal" />

// Con límite
<UpgradePrompt
  feature="maxPostsPerMonth"
  limitCheck={{ allowed: false, current: 30, limit: 30, percentage: 100 }}
/>
```

### UsageMeter

```typescript
import { UsageMeter } from "@/components/usage-meter";

// Simple
<UsageMeter limitKey="maxPostsPerMonth" label="Posts este mes" />

// Con warning
<UsageMeter
  limitKey="aiCaptionsPerMonth"
  label="Captions con IA"
  showWarning={true}
  warningThreshold={80}
/>

// Resumen de todo el uso
<UsageSummary />
```

### UsageAlert

```typescript
import { UsageAlert } from "@/components/usage-meter";

// Muestra alerta solo cuando está cerca del límite (>80%)
<UsageAlert limitKey="maxPostsPerMonth" />
```

---

## 📊 CONFIGURACIÓN DE PLANES

### Plan EMPRENDE ($25/mes)

```typescript
{
  id: 'emprende',
  limits: {
    maxBrands: 1,
    maxUsers: 1,
    maxSocialAccounts: 2,
    maxPostsPerMonth: 30,
    aiCaptionsPerMonth: 20,
    aiImagesPerMonth: 5,
  },
  features: {
    multiBrand: false,
    multiUser: false,
    aiAssistant: false,
    calendarView: 'weekly',
    advancedReports: false,
    // ... más features
  }
}
```

### Plan CRECE ($50/mes) — ⭐ MÁS POPULAR

```typescript
{
  id: 'crece',
  limits: {
    maxBrands: 3,
    maxUsers: 3,
    maxSocialAccounts: 6,
    maxPostsPerMonth: 120,
    aiCaptionsPerMonth: 100,
    aiImagesPerMonth: 30,
  },
  features: {
    multiBrand: true,
    multiUser: true,
    aiAssistant: 'basic',
    calendarView: 'monthly',
    advancedReports: true,
    // ... más features
  },
  badge: 'MÁS POPULAR',
  recommended: true,
}
```

### Plan DOMINA ($100/mes)

```typescript
{
  id: 'domina',
  limits: {
    maxBrands: null, // Ilimitado
    maxUsers: 10,
    maxSocialAccounts: 20,
    maxPostsPerMonth: null, // Ilimitado
    aiCaptionsPerMonth: null, // Ilimitado
    aiImagesPerMonth: 100,
  },
  features: {
    multiBrand: true,
    multiUser: true,
    aiAssistant: 'full',
    calendarView: 'quarterly',
    advancedReports: true,
    whiteLabelReports: true,
    benchmark: true,
    apiAccess: true,
    // ... todos los features
  }
}
```

---

## 🧪 EJEMPLOS DE USO

### Dashboard con Usage Meters

```typescript
// app/dashboard/page.tsx
import { UsageSummary } from "@/components/usage-meter";

export default function DashboardPage() {
  return (
    <AppLayout>
      <UsageSummary />
      {/* Resto del dashboard */}
    </AppLayout>
  );
}
```

### Calendario con Feature Gate

```typescript
// app/calendario/page.tsx
import { FeatureGate } from "@/components/feature-gate";

export default function CalendarPage() {
  return (
    <AppLayout>
      <FeatureGate feature="calendarView" mode="modal">
        <CalendarView />
      </FeatureGate>
      
      <FeatureGate feature="advancedScheduling">
        <AdvancedSchedulingOptions />
      </FeatureGate>
    </AppLayout>
  );
}
```

### Reportes con Feature Gate

```typescript
// app/reportes/page.tsx
import { FeatureGate } from "@/components/feature-gate";

export default function ReportsPage() {
  return (
    <AppLayout>
      <FeatureGate feature="advancedReports" fallback={<BasicReports />}>
        <AdvancedReports />
      </FeatureGate>
      
      <FeatureGate feature="whiteLabelReports">
        <ExportWithBranding />
      </FeatureGate>
      
      <FeatureGate feature="benchmark">
        <IndustryBenchmark />
      </FeatureGate>
    </AppLayout>
  );
}
```

### Equipo con Feature Gate

```typescript
// app/equipo/page.tsx
import { FeatureGate } from "@/components/feature-gate";

export default function TeamPage() {
  return (
    <AppLayout>
      <FeatureGate feature="teamManagement">
        <TeamManagement />
      </FeatureGate>
      
      <FeatureGate feature="advancedRoles">
        <AdvancedRoles />
      </FeatureGate>
    </AppLayout>
  );
}
```

---

## 🔄 FLUJO DE UPGRADE

1. Usuario intenta usar feature bloqueado
2. FeatureGate detecta que `canAccess(feature)` es `false`
3. Muestra UpgradePrompt
4. Usuario hace click en "Upgrade a CRECE/DOMINA"
5. Redirige a `/billing/upgrade?feature=xxx`
6. Usuario completa upgrade en WooCommerce
7. Webhook actualiza suscripción
8. Usuario recarga página → feature desbloqueado

---

## ✅ CHECKLIST DE IMPLEMENTACIÓN

- [x] Configuración de planes en `lib/plan-config.ts`
- [x] Hook `usePlanFeatures` para verificar features
- [x] Componente `FeatureGate` para gating
- [x] Componente `UpgradePrompt` para prompts de upgrade
- [x] Componente `UsageMeter` para medidores de uso
- [x] Componente `UsageAlert` para alertas
- [x] Actualizar `Progress` component con `indicatorClassName`

---

## 🚀 PRÓXIMOS PASOS (FASE 9.3)

1. **UI de Billing** — Página de comparación de planes
2. **Integración con WooCommerce** — Checkout de upgrade
3. **Webhook Handler** — Sincronización de suscripciones
4. **Dashboard por Plan** — Widgets específicos por plan

---

**Documentación creada:** 31 de marzo de 2026  
**Próxima actualización:** Después de FASE 9.3 (UI de Billing)
