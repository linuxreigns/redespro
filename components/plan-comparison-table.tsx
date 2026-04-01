"use client";

import type { ReactNode } from "react";
import { CheckCircle2, X } from "lucide-react";
import { PLAN_CONFIGS, type PlanName } from "@/lib/plan-config";

interface PlanComparisonTableProps {
  currentPlan?: PlanName;
}

interface FeatureRow {
  category: string;
  feature: string;
  emprende: boolean | string;
  crece: boolean | string;
  domina: boolean | string;
}

const featureRows: FeatureRow[] = [
  // Límites
  {
    category: 'Límites',
    feature: 'Marcas',
    emprende: '1',
    crece: '3',
    domina: 'Ilimitadas',
  },
  {
    category: 'Límites',
    feature: 'Usuarios',
    emprende: '1',
    crece: '3',
    domina: '10',
  },
  {
    category: 'Límites',
    feature: 'Cuentas sociales',
    emprende: '2',
    crece: '6',
    domina: '20',
  },
  {
    category: 'Límites',
    feature: 'Posts por mes',
    emprende: '30',
    crece: '120',
    domina: 'Ilimitados',
  },
  {
    category: 'Límites',
    feature: 'Captions con IA',
    emprende: '20',
    crece: '100',
    domina: 'Ilimitados',
  },
  {
    category: 'Límites',
    feature: 'Imágenes con IA',
    emprende: '5',
    crece: '30',
    domina: '100',
  },
  {
    category: 'Límites',
    feature: 'Archivos en biblioteca',
    emprende: '100',
    crece: '1000',
    domina: '10,000',
  },
  
  // Características
  {
    category: 'Características',
    feature: 'Vista del calendario',
    emprende: 'Semanal',
    crece: 'Mensual',
    domina: 'Trimestral',
  },
  {
    category: 'Características',
    feature: 'Programación anticipada',
    emprende: '7 días',
    crece: '30 días',
    domina: '90 días',
  },
  {
    category: 'Características',
    feature: 'Asistente IA',
    emprende: 'No',
    crece: 'Básico',
    domina: 'Completo',
  },
  {
    category: 'Características',
    feature: 'Análisis de imágenes',
    emprende: 'No',
    crece: 'No',
    domina: 'Sí',
  },
  
  // Reportes
  {
    category: 'Reportes',
    feature: 'Reportes básicos',
    emprende: true,
    crece: true,
    domina: true,
  },
  {
    category: 'Reportes',
    feature: 'Reportes avanzados',
    emprende: false,
    crece: true,
    domina: true,
  },
  {
    category: 'Reportes',
    feature: 'Comparativas',
    emprende: false,
    crece: true,
    domina: true,
  },
  {
    category: 'Reportes',
    feature: 'White-label',
    emprende: false,
    crece: false,
    domina: true,
  },
  {
    category: 'Reportes',
    feature: 'Benchmark vs industria',
    emprende: false,
    crece: false,
    domina: true,
  },
  
  // Colaboración
  {
    category: 'Colaboración',
    feature: 'Gestión de equipo',
    emprende: false,
    crece: true,
    domina: true,
  },
  {
    category: 'Colaboración',
    feature: 'Roles avanzados',
    emprende: false,
    crece: false,
    domina: true,
  },
  {
    category: 'Colaboración',
    feature: 'Audit log',
    emprende: false,
    crece: false,
    domina: true,
  },
  
  // Integraciones
  {
    category: 'Integraciones',
    feature: 'API Access',
    emprende: false,
    crece: false,
    domina: true,
  },
  {
    category: 'Integraciones',
    feature: 'Webhooks',
    emprende: false,
    crece: false,
    domina: true,
  },
  {
    category: 'Integraciones',
    feature: 'Integraciones custom',
    emprende: false,
    crece: false,
    domina: true,
  },
  
  // Soporte
  {
    category: 'Soporte',
    feature: 'Soporte por email',
    emprende: true,
    crece: true,
    domina: true,
  },
  {
    category: 'Soporte',
    feature: 'Soporte por chat',
    emprende: false,
    crece: true,
    domina: true,
  },
  {
    category: 'Soporte',
    feature: 'Soporte por Slack',
    emprende: false,
    crece: false,
    domina: true,
  },
  {
    category: 'Soporte',
    feature: 'Soporte prioritario',
    emprende: false,
    crece: false,
    domina: true,
  },
  {
    category: 'Soporte',
    feature: 'Manager dedicado',
    emprende: false,
    crece: false,
    domina: true,
  },
];

export function PlanComparisonTable({ currentPlan }: PlanComparisonTableProps) {
  const plans = Object.values(PLAN_CONFIGS);

  const renderValue = (value: boolean | string) => {
    if (typeof value === 'boolean') {
      return value ? (
        <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" />
      ) : (
        <X className="h-5 w-5 text-muted-foreground/30 mx-auto" />
      );
    }
    return <span className="text-sm font-medium">{value}</span>;
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="sticky left-0 z-10 bg-background p-4 text-left font-medium min-w-[200px]">
              Característica
            </th>
            {plans.map((plan) => (
              <th
                key={plan.id}
                className={`p-4 text-center min-w-[150px] ${
                  currentPlan === plan.id ? 'bg-muted' : ''
                } ${plan.recommended ? 'border-primary border-t-2' : ''}`}
              >
                <div className="flex flex-col items-center gap-2">
                  <span className="font-semibold">{plan.displayName}</span>
                  {plan.badge && (
                    <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                      {plan.badge}
                    </span>
                  )}
                  <span className="text-lg font-bold">
                    ${plan.pricing.monthly}<span className="text-sm font-normal text-muted-foreground">/mes</span>
                  </span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {featureRows.reduce((acc: ReactNode[], row, index) => {
            // Category header
            const showCategory = index === 0 || featureRows[index - 1].category !== row.category;
            
            if (showCategory) {
              acc.push(
                <tr key={`category-${row.category}`} className="bg-muted/50">
                  <td colSpan={4} className="p-3 font-semibold">
                    {row.category}
                  </td>
                </tr>
              );
            }
            
            // Feature row
            acc.push(
              <tr key={row.feature} className="border-b hover:bg-muted/30">
                <td className="sticky left-0 z-10 bg-background p-4 text-sm">
                  {row.feature}
                </td>
                <td className={`p-4 text-center ${currentPlan === 'emprende' ? 'bg-muted' : ''}`}>
                  {renderValue(row.emprende)}
                </td>
                <td className={`p-4 text-center ${currentPlan === 'crece' ? 'bg-muted' : ''}`}>
                  {renderValue(row.crece)}
                </td>
                <td className={`p-4 text-center ${currentPlan === 'domina' ? 'bg-muted' : ''}`}>
                  {renderValue(row.domina)}
                </td>
              </tr>
            );
            
            return acc;
          }, [])}
        </tbody>
      </table>
    </div>
  );
}
