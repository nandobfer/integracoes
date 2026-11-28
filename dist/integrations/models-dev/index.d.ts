import { type IntegrationDefinition } from "../../core/definition";
/**
 * Integração "Preços de modelos (models.dev)" (subpath `/models-dev`) — parte PURA: a definição e a leitura do
 * catálogo público de preços. A busca com cópia em memória e no banco (`ai_price_catalogs`) fica em `./server`.
 */
export * from "./catalog";
export declare const MODELS_DEV_INTEGRATION_ID = "models_dev";
export interface ModelsDevValues {
    apiUrl: string;
    [key: string]: unknown;
}
export declare function modelsDevIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
