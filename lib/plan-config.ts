/**
 * Plan Configuration — Configuración de planes y features
 * Define qué features y límites tiene cada plan
 */

export type PlanName = 'emprende' | 'crece' | 'domina';

export interface PlanFeatures {
  // Multi-tenancy
  multiBrand: boolean;
  multiUser: boolean;
  multiAccount: boolean;
  
  // IA Features
  aiCaptions: boolean;
  aiImages: boolean;
  aiHashtags: boolean;
  aiAssistant: false | 'basic' | 'full';
  aiImageAnalysis: boolean;
  
  // Content
  calendarView: 'weekly' | 'monthly' | 'quarterly';
  contentLibrary: boolean;
  advancedScheduling: boolean;
  
  // Analytics
  basicReports: boolean;
  advancedReports: boolean;
  comparativeReports: boolean;
  whiteLabelReports: boolean;
  benchmark: boolean;
  
  // Collaboration
  teamManagement: boolean;
  advancedRoles: boolean;
  auditLog: boolean;
  
  // Integrations
  apiAccess: boolean;
  webhooks: boolean;
  customIntegrations: boolean;
  
  // Support
  emailSupport: boolean;
  chatSupport: boolean;
  slackSupport: boolean;
  prioritySupport: boolean;
  dedicatedManager: boolean;
}

export interface PlanLimits {
  maxBrands: number | null;
  maxUsers: number | null;
  maxSocialAccounts: number | null;
  maxPostsPerMonth: number | null;
  maxScheduleDays: number | null;
  aiCaptionsPerMonth: number | null;
  aiImagesPerMonth: number | null;
  libraryFiles: number | null;
}

export interface PlanPricing {
  monthly: number;
  annual: number;
  currency: string;
  trialDays: number;
  savingsAnnual: number;
  savingsPercentage: number;
}

export interface PlanConfig {
  id: PlanName;
  name: string;
  displayName: string;
  description: string;
  tagline: string;
  features: PlanFeatures;
  limits: PlanLimits;
  pricing: PlanPricing;
  badge?: string;
  recommended: boolean;
}

/**
 * Configuración de planes
 * Esta configuración debe coincidir con la de WooCommerce
 */
export const PLAN_CONFIGS: Record<PlanName, PlanConfig> = {
  emprende: {
    id: 'emprende',
    name: 'EMPRENDE',
    displayName: 'Emprende',
    description: 'Todo lo que necesitas para empezar',
    tagline: 'Perfecto para emprendedores individuales',
    features: {
      multiBrand: false,
      multiUser: false,
      multiAccount: false,
      aiCaptions: true,
      aiImages: true,
      aiHashtags: true,
      aiAssistant: false,
      aiImageAnalysis: false,
      calendarView: 'weekly',
      contentLibrary: true,
      advancedScheduling: false,
      basicReports: true,
      advancedReports: false,
      comparativeReports: false,
      whiteLabelReports: false,
      benchmark: false,
      teamManagement: false,
      advancedRoles: false,
      auditLog: false,
      apiAccess: false,
      webhooks: false,
      customIntegrations: false,
      emailSupport: true,
      chatSupport: false,
      slackSupport: false,
      prioritySupport: false,
      dedicatedManager: false,
    },
    limits: {
      maxBrands: 1,
      maxUsers: 1,
      maxSocialAccounts: 2,
      maxPostsPerMonth: 30,
      maxScheduleDays: 7,
      aiCaptionsPerMonth: 20,
      aiImagesPerMonth: 5,
      libraryFiles: 100,
    },
    pricing: {
      monthly: 25,
      annual: 250,
      currency: 'USD',
      trialDays: 14,
      savingsAnnual: 2,
      savingsPercentage: 17,
    },
    badge: undefined,
    recommended: false,
  },
  
  crece: {
    id: 'crece',
    name: 'CRECE',
    displayName: 'Crece',
    description: 'El plan de los negocios que van en serio',
    tagline: 'El favorito de los negocios que crecen',
    features: {
      multiBrand: true,
      multiUser: true,
      multiAccount: true,
      aiCaptions: true,
      aiImages: true,
      aiHashtags: true,
      aiAssistant: 'basic',
      aiImageAnalysis: false,
      calendarView: 'monthly',
      contentLibrary: true,
      advancedScheduling: true,
      basicReports: true,
      advancedReports: true,
      comparativeReports: true,
      whiteLabelReports: false,
      benchmark: false,
      teamManagement: true,
      advancedRoles: false,
      auditLog: false,
      apiAccess: false,
      webhooks: false,
      customIntegrations: false,
      emailSupport: true,
      chatSupport: true,
      slackSupport: false,
      prioritySupport: false,
      dedicatedManager: false,
    },
    limits: {
      maxBrands: 3,
      maxUsers: 3,
      maxSocialAccounts: 6,
      maxPostsPerMonth: 120,
      maxScheduleDays: 30,
      aiCaptionsPerMonth: 100,
      aiImagesPerMonth: 30,
      libraryFiles: 1000,
    },
    pricing: {
      monthly: 50,
      annual: 500,
      currency: 'USD',
      trialDays: 14,
      savingsAnnual: 2,
      savingsPercentage: 17,
    },
    badge: 'MÁS POPULAR',
    recommended: true,
  },
  
  domina: {
    id: 'domina',
    name: 'DOMINA',
    displayName: 'Domina',
    description: 'Sin límites. Sin compromisos. Domina tu industria.',
    tagline: 'Para quienes quieren ser los mejores',
    features: {
      multiBrand: true,
      multiUser: true,
      multiAccount: true,
      aiCaptions: true,
      aiImages: true,
      aiHashtags: true,
      aiAssistant: 'full',
      aiImageAnalysis: true,
      calendarView: 'quarterly',
      contentLibrary: true,
      advancedScheduling: true,
      basicReports: true,
      advancedReports: true,
      comparativeReports: true,
      whiteLabelReports: true,
      benchmark: true,
      teamManagement: true,
      advancedRoles: true,
      auditLog: true,
      apiAccess: true,
      webhooks: true,
      customIntegrations: true,
      emailSupport: true,
      chatSupport: true,
      slackSupport: true,
      prioritySupport: true,
      dedicatedManager: true,
    },
    limits: {
      maxBrands: null,
      maxUsers: 10,
      maxSocialAccounts: 20,
      maxPostsPerMonth: null,
      maxScheduleDays: 90,
      aiCaptionsPerMonth: null,
      aiImagesPerMonth: 100,
      libraryFiles: 10000,
    },
    pricing: {
      monthly: 100,
      annual: 1000,
      currency: 'USD',
      trialDays: 14,
      savingsAnnual: 2,
      savingsPercentage: 17,
    },
    badge: undefined,
    recommended: false,
  },
};

/**
 * Obtener configuración de un plan
 */
export function getPlanConfig(planName: PlanName | string): PlanConfig {
  return PLAN_CONFIGS[planName as PlanName] || PLAN_CONFIGS.emprende;
}

/**
 * Obtener siguiente plan
 */
export function getNextPlan(currentPlan: PlanName): PlanName | null {
  const planOrder: PlanName[] = ['emprende', 'crece', 'domina'];
  const currentIndex = planOrder.indexOf(currentPlan);
  
  if (currentIndex === -1 || currentIndex >= planOrder.length - 1) {
    return null; // Ya está en el plan máximo
  }
  
  return planOrder[currentIndex + 1];
}

/**
 * Obtener nombre del feature para UI
 */
export function getFeatureName(featureKey: string): string {
  const featureNames: Record<string, string> = {
    multiBrand: 'Múltiples Marcas',
    multiUser: 'Equipo de Trabajo',
    multiAccount: 'Múltiples Cuentas',
    calendarView: 'Vista de Calendario',
    advancedReports: 'Reportes Avanzados',
    whiteLabelReports: 'Reportes White-Label',
    benchmark: 'Benchmark vs Industria',
    apiAccess: 'API Access',
    aiAssistant: 'Asistente IA Estratégico',
    aiImageAnalysis: 'Análisis de Imágenes con IA',
    teamManagement: 'Gestión de Equipo',
    advancedRoles: 'Roles Avanzados',
    auditLog: 'Audit Log',
    webhooks: 'Webhooks',
    customIntegrations: 'Integraciones Custom',
    slackSupport: 'Soporte por Slack',
    prioritySupport: 'Soporte Prioritario',
    dedicatedManager: 'Manager Dedicado',
  };
  
  return featureNames[featureKey] || featureKey;
}

/**
 * Obtener mensaje de upgrade para un feature
 */
export function getUpgradeMessage(featureKey: string, nextPlan: PlanName): string {
  const messages: Record<string, string> = {
    multiBrand: `Gestiona marcas ilimitadas con ${nextPlan.toUpperCase()}`,
    multiUser: `Invita hasta ${nextPlan === 'crece' ? '3' : '10'} usuarios con ${nextPlan.toUpperCase()}`,
    calendarView: `Vista ${nextPlan === 'crece' ? 'mensual' : 'trimestral'} con ${nextPlan.toUpperCase()}`,
    advancedReports: `Reportes avanzados con ${nextPlan.toUpperCase()}`,
    whiteLabelReports: `Reportes white-label con ${nextPlan.toUpperCase()}`,
    benchmark: `Benchmark vs industria con ${nextPlan.toUpperCase()}`,
    apiAccess: `API access con ${nextPlan.toUpperCase()}`,
    aiAssistant: `Asistente IA completo con ${nextPlan.toUpperCase()}`,
  };
  
  return messages[featureKey] || `Disponible en ${nextPlan.toUpperCase()}`;
}
