import type { Model } from "mongoose";
import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type ModelsDevCatalog } from "./catalog";
import { type IAiPriceCatalog } from "./model";
/**
 * Servidor do models.dev e das cópias de catálogos de preço. `loadPriceCatalog` serve a qualquer fonte pública: lê com
 * prazo próprio, guarda em memória por 6 h e grava a última cópia boa em `ai_price_catalogs` (no máximo 1 vez por
 * hora). Fonte que falha: vale a cópia em memória, depois a do banco, com aviso no log; sem cópia, `null`. A falha fica
 * registrada por `PRICE_CATALOG_FAILURE_BACKOFF_MS`: nessa janela não há nova busca (nem novo aviso). Cancelamento de
 * quem pediu propaga.
 */
export { AiPriceCatalog, type IAiPriceCatalog } from "./model";
export declare const PRICE_CATALOG_TIMEOUT_MS = 8000;
/** Depois de uma falha da fonte, as leituras seguintes usam a cópia (ou ficam sem preço) por este prazo. */
export declare const PRICE_CATALOG_FAILURE_BACKOFF_MS = 90000;
export interface CatalogCopy<T> {
    data: T;
    at: string;
}
export interface ModelsDevServerOptions {
    /** Modelo das cópias (padrão: o `AiPriceCatalog` da biblioteca, coleção `ai_price_catalogs`). */
    model?: () => Model<IAiPriceCatalog>;
}
export declare function configureModelsDev(next: ModelsDevServerOptions): void;
/** Somente testes: zera as cópias em memória. */
export declare function resetPriceCatalogsForTests(): void;
/** Grava a cópia boa da fonte (no máximo 1 vez por hora por processo); falha só vira aviso. */
export declare function persistCatalogCopy(source: string, data: unknown): Promise<void>;
/** Última cópia gravada da fonte (`null` sem cópia ou sem banco). */
export declare function storedCatalogCopy<T>(source: string): Promise<CatalogCopy<T> | null>;
/** Catálogo de uma fonte pública (ver o comentário do módulo). `fresh` (teste da integração) sempre busca. */
export declare function loadPriceCatalog<T>(source: string, label: string, fetchCatalog: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal, fresh?: boolean): Promise<CatalogCopy<T> | null>;
/** Catálogo do models.dev (Anthropic, OpenAI, Gemini). `fresh` relê (teste da integração). */
export declare function loadModelsDevCatalog(signal?: AbortSignal, loadOptions?: {
    fresh?: boolean;
}): Promise<CatalogCopy<ModelsDevCatalog> | null>;
/** Teste de conexão: relê o catálogo agora e conta os modelos com preço. */
export declare const testModelsDev: IntegrationTester;
export declare function modelsDevServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind"> & ModelsDevServerOptions): IntegrationServerAdapter;
