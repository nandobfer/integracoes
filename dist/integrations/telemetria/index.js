/**
 * Telemetria: catálogo de operações, contrato do lote, categorias de erro e limites. Independente da central de
 * integrações: usar este módulo não exige `createIntegrationsServer`, Mongoose nem React.
 */
export * from "./catalog.js";
export * from "./protocol.js";
export * from "./errors.js";
export { telemetryBatchSchema } from "./schema.js";
