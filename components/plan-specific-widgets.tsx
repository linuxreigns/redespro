"use client";

import { usePlanFeatures } from "@/hooks/use-plan-features";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UsageMeter, UsageSummary } from "@/components/usage-meter";
import { FeatureGate } from "@/components/feature-gate";
import { TrendingUp, Users, Building2, Calendar, Sparkles, BarChart3, Target, Zap } from "lucide-react";

/**
 * Widgets específicos por plan
 * Se renderizan condicionalmente según el plan del usuario
 */

// ==================== EMPRENDE WIDGETS ====================

export function EmprendeWidgets() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Posts This Month */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Posts este mes</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <UsageMeter limitKey="maxPostsPerMonth" showPercentage={false} />
        </CardContent>
      </Card>

      {/* IA Captions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Captions con IA</CardTitle>
          <Sparkles className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <UsageMeter limitKey="aiCaptionsPerMonth" showPercentage={false} />
        </CardContent>
      </Card>

      {/* IA Images */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Imágenes con IA</CardTitle>
          <Target className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <UsageMeter limitKey="aiImagesPerMonth" showPercentage={false} />
        </CardContent>
      </Card>

      {/* Upgrade Prompt */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-sm">¿Necesitas más?</CardTitle>
          <CardDescription>Upgrade a CRECE para más capacidad</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• 120 posts/mes (vs 30)</li>
            <li>• 100 captions IA (vs 20)</li>
            <li>• 3 usuarios (vs 1)</li>
          </ul>
          <a href="/billing/upgrade" className="text-primary text-sm font-medium hover:underline block mt-2">
            Ver planes →
          </a>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== CRECE WIDGETS ====================

export function CreceWidgets() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Posts This Month */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Posts este mes</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <UsageMeter limitKey="maxPostsPerMonth" />
        </CardContent>
      </Card>

      {/* Team Members */}
      <FeatureGate feature="teamManagement">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Equipo</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <UsageMeter limitKey="maxUsers" />
          </CardContent>
        </Card>
      </FeatureGate>

      {/* Brands */}
      <FeatureGate feature="multiBrand">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Marcas</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <UsageMeter limitKey="maxBrands" />
          </CardContent>
        </Card>
      </FeatureGate>

      {/* Performance Score */}
      <FeatureGate feature="advancedReports">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">78</div>
            <p className="text-xs text-muted-foreground">+12% vs mes anterior</p>
          </CardContent>
        </Card>
      </FeatureGate>
    </div>
  );
}

// ==================== DOMINA WIDGETS ====================

export function DominaWidgets() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Usage Summary */}
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle className="text-sm">Uso del Plan</CardTitle>
          <CardDescription>Resumen de uso mensual</CardDescription>
        </CardHeader>
        <CardContent>
          <UsageSummary />
        </CardContent>
      </Card>

      {/* Team Activity */}
      <FeatureGate feature="teamManagement">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Equipo Activo</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">7/10</div>
            <p className="text-xs text-muted-foreground">Miembros activos</p>
          </CardContent>
        </Card>
      </FeatureGate>

      {/* Brands Performance */}
      <FeatureGate feature="multiBrand">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Marcas</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">Marcas activas</p>
          </CardContent>
        </Card>
      </FeatureGate>

      {/* API Usage */}
      <FeatureGate feature="apiAccess">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API Calls</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,234</div>
            <p className="text-xs text-muted-foreground">Este mes</p>
          </CardContent>
        </Card>
      </FeatureGate>

      {/* Benchmark */}
      <FeatureGate feature="benchmark">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Benchmark</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+50%</div>
            <p className="text-xs text-muted-foreground">Sobre el promedio de industria</p>
          </CardContent>
        </Card>
      </FeatureGate>
    </div>
  );
}

// ==================== PLAN WIDGETS SELECTOR ====================

export function PlanWidgets() {
  const { planName } = usePlanFeatures();

  switch (planName) {
    case 'emprende':
      return <EmprendeWidgets />;
    case 'crece':
      return <CreceWidgets />;
    case 'domina':
      return <DominaWidgets />;
    default:
      return <EmprendeWidgets />;
  }
}
