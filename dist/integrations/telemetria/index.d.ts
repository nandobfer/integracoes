/**
 * Telemetria: catálogo de operações, contrato do lote, categorias de erro e limites. Independente da central de
 * integrações: usar este módulo não exige `createIntegrationsServer`, Mongoose nem React.
 */
export * from "./catalog";
export * from "./protocol";
export * from "./errors";
export { telemetryBatchSchema } from "./schema";
