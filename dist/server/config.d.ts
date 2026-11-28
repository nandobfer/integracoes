import { type IntegrationDefinition } from "../core/definition";
import { type PublicFieldDef, type PublicFieldValue } from "../core/fields";
import type { SecretSource } from "../core/dto";
import type { StoredApiKey, StoredIntegration } from "./store-types";
/**
 * Resolvedor de configuração das integrações — SOMENTE servidor.
 *
 * Precedência por campo: valor no banco → variável de ambiente legada → default do código.
 * Segredos: valor cifrado no banco (decifrado aqui) → ambiente. Um segredo limpo explicitamente
 * (`null` no banco) NÃO cai no ambiente: limpar significa desligar.
 */
export interface ResolvedIntegration<Values = Record<string, unknown>> {
    id: string;
    /** Documentação Swagger (OpenAPI 3.x) cadastrada; sem fallback do ambiente. */
    swaggerUrl?: string;
    values: Values;
    /** Hash dos valores efetivos. Singletons se reconstroem quando ele muda. */
    version: string;
    /** De onde veio cada segredo — a tela mostra sem nunca devolver o valor. */
    secretSources: Record<string, SecretSource>;
    /** Segredos que existem no banco mas não puderam ser decifrados. */
    secretErrors: string[];
    stored: boolean;
}
export declare function coercePublicValue(field: PublicFieldDef, raw: unknown): PublicFieldValue | undefined;
/** Valor efetivo de um campo público, com a precedência banco → env → default. */
export declare function resolvePublicField(field: PublicFieldDef, stored: StoredIntegration | null): PublicFieldValue | undefined;
/** Chaves em uso de um chaveiro em rodízio (sem principal), na ordem de cadastro (`createdAt`, depois `id`). */
export declare function rotationApiKeysOf(stored: Pick<StoredIntegration, "apiKeys" | "selectedApiKeyIds"> | null): StoredApiKey[];
/** Chave principal do chaveiro (`null` sem chaveiro, sem principal ou com o id inexistente). */
export declare function activeApiKeyOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId"> | null): StoredApiKey | null;
/**
 * Chaves em uso no rodízio, da mais antiga para a mais nova. Sem principal válida: `[]` (não
 * configurado). A principal sempre entra; ids que não existem mais saem; sem o campo, o rodízio é só
 * a principal.
 */
export declare function selectedApiKeysOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId" | "selectedApiKeyIds"> | null): StoredApiKey[];
export declare function buildResolvedIntegration<Values = Record<string, unknown>>(def: IntegrationDefinition, stored: StoredIntegration | null): ResolvedIntegration<Values>;
/**
 * Todos os campos obrigatórios preenchidos (públicos visíveis fora de card e segredos legíveis)?
 * Não diz se a conexão funciona — isso é o status do teste.
 */
export declare function isIntegrationConfigured(def: Pick<IntegrationDefinition, "publicFields" | "secretFields">, resolved: Pick<ResolvedIntegration, "values" | "secretSources" | "secretErrors">): boolean;
export declare function getIntegration<Values = Record<string, unknown>>(id: string): Promise<ResolvedIntegration<Values>>;
/** Documentação servida pela própria aplicação (`managedSwaggerPath`): URL interna + caminho. */
export declare function managedSwaggerUrl(def: Pick<IntegrationDefinition, "managedSwaggerPath">): Promise<string | undefined>;
export declare function getIntegrationConfig<Values = Record<string, unknown>>(id: string): Promise<Values>;
/** URL padrão para o servidor chamar a si mesmo: a porta do processo. */
export declare function defaultInternalBaseUrl(): string;
/** Id da integração Crons (dona da URL base interna). */
export declare const CRONS_INTEGRATION_ID = "crons";
/**
 * URL para o servidor chamar a si mesmo (crons e teste da API interna), já com o subcaminho público
 * (`basePath`): os chamadores só acrescentam `/api/...`. Vem do campo `internalBaseUrl` da
 * integração Crons, quando registrada.
 */
export declare function getInternalBaseUrl(): Promise<string>;
