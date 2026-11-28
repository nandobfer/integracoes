import type { IntegrationsPersistence } from "../server/persistence";
/**
 * Adaptador Mongoose da persistência (padrão da central): as coleções e formas de sempre, com o
 * `_auditContext` em toda gravação de configuração (o plugin de auditoria do app lê o ator dali).
 */
export declare function mongoosePersistence(): IntegrationsPersistence;
