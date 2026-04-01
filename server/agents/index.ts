/**
 * Agents — Capa de agentes inteligentes AaaS
 * 
 * Los agentes trabajan activamente para analizar, planificar y optimizar
 * el contenido de redes sociales de cada negocio.
 */

export { StrategistAgent, strategistAgent } from "./strategist/StrategistAgent";
export { ContentPlannerAgent, contentPlannerAgent } from "./content-planner/ContentPlannerAgent";
export { PerformanceAnalystAgent, performanceAnalystAgent } from "./performance/PerformanceAnalystAgent";
export { OptimizerAgent, optimizerAgent } from "./optimizer/OptimizerAgent";

// Tipos exportados desde el StrategistAgent
export type {
  StrategistInput,
  StrategistOutput,
  RawStrategyResponse,
} from "./strategist/StrategistAgent";

// Tipos exportados desde ContentPlannerAgent
export type { ContentIdea, ContentPlanInput, ContentPlanOutput } from "./content-planner/ContentPlannerAgent";

// Tipos exportados desde PerformanceAnalystAgent
export type {
  PerformanceInsight,
  PerformanceReport,
  PostPerformance,
  PerformanceAnalysisInput,
} from "./performance/PerformanceAnalystAgent";

// Tipos exportados desde OptimizerAgent
export type {
  OptimizationRecommendation,
  OptimizationReport,
  StrategyAdjustment,
  OptimizationInput,
} from "./optimizer/OptimizerAgent";
