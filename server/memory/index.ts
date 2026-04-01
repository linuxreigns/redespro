/**
 * Memory Services — Capa de memoria para agentes AaaS
 * 
 * Estos servicios gestionan el estado persistente que los agentes
 * necesitan para trabajar de forma inteligente y contextual.
 */

export { BusinessMemory, businessMemory } from "./BusinessMemory";
export { StrategyMemory, strategyMemory } from "./StrategyMemory";
export { LearningMemory, learningMemory } from "./LearningMemory";

// Tipos re-exportados para conveniencia
export type {
  ContentPillar,
  VisualStyle,
  BusinessProfile,
  InsertBusinessProfile,
} from "../../shared/models/business-profile";

export type {
  StrategyPillar,
  BestPostingTimes,
  HashtagStrategy,
  ContentStrategy,
  InsertContentStrategy,
} from "../../shared/models/content-strategy";

export type {
  LearningItem,
  PostMetrics,
  AgentLearning,
  InsertAgentLearning,
} from "../../shared/models/agent-learnings";
