import { IntegrationDefinition } from '../core/definition.js';
import { IntegrationEnvironment, PublicFieldDef, PublicFieldValue } from '../core/fields.js';
import { SecretSource } from '../core/dto.js';
import { StoredIntegration, StoredApiKey } from './store-types.js';
import '../core/crons.js';
import '../core/schedule.js';
import '../core/log-format.js';
import './secret-box.js';

/**
 * Resolvedor de configuração das integrações — SOMENTE servidor.
 *
 * Precedência por campo: valor no banco → variável de ambiente legada → default do código.
 * Segredos: valor cifrado no banco (decifrado aqui) → ambiente. Um segredo limpo explicitamente
 * (`null` no banco) NÃO cai no ambiente: limpar significa desligar.
 */
interface ResolvedIntegration<Values = Record<string, unknown>> {
    id: string;
    environment: IntegrationEnvironment;
    debugMode: boolean;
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
declare function coercePublicValue(field: PublicFieldDef, raw: unknown): PublicFieldValue | undefined;
/** Valor efetivo de um campo público, com a precedência banco → env → default. */
declare function resolvePublicField(field: PublicFieldDef, stored: StoredIntegration | null): PublicFieldValue | undefined;
/** Chave principal do chaveiro (`null` sem chaveiro, sem principal ou com o id inexistente). */
declare function activeApiKeyOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId"> | null): StoredApiKey | null;
/**
 * Chaves em uso no rodízio, da mais antiga para a mais nova. Sem principal válida: `[]` (não
 * configurado). A principal sempre entra; ids que não existem mais saem; sem o campo, o rodízio é só
 * a principal.
 */
declare function selectedApiKeysOf(stored: Pick<StoredIntegration, "apiKeys" | "activeApiKeyId" | "selectedApiKeyIds"> | null): StoredApiKey[];
declare function buildResolvedIntegration<Values = Record<string, unknown>>(def: IntegrationDefinition, stored: StoredIntegration | null): ResolvedIntegration<Values>;
/**
 * Todos os campos obrigatórios preenchidos (públicos visíveis fora de card e segredos legíveis)?
 * Não diz se a conexão funciona — isso é o status do teste.
 */
declare function isIntegrationConfigured(def: Pick<IntegrationDefinition, "publicFields" | "secretFields">, resolved: Pick<ResolvedIntegration, "values" | "secretSources" | "secretErrors">): boolean;
declare function getIntegration<Values = Record<string, unknown>>(id: string): Promise<ResolvedIntegration<Values>>;
/** Documentação servida pela própria aplicação (`managedSwaggerPath`): URL interna + caminho. */
declare function managedSwaggerUrl(def: Pick<IntegrationDefinition, "managedSwaggerPath">): Promise<string | undefined>;
declare function getIntegrationConfig<Values = Record<string, unknown>>(id: string): Promise<Values>;
/** URL padrão para o servidor chamar a si mesmo: a porta do processo. */
declare function defaultInternalBaseUrl(): string;
/** Id da integração Crons (dona da URL base interna). */
declare const CRONS_INTEGRATION_ID = "crons";
/**
 * URL para o servidor chamar a si mesmo (crons e teste da API interna), já com o subcaminho público
 * (`basePath`): os chamadores só acrescentam `/api/...`. Vem do campo `internalBaseUrl` da
 * integração Crons, quando registrada.
 */
declare function getInternalBaseUrl(): Promise<string>;

export { CRONS_INTEGRATION_ID, type ResolvedIntegration, activeApiKeyOf, buildResolvedIntegration, coercePublicValue, defaultInternalBaseUrl, getIntegration, getIntegrationConfig, getInternalBaseUrl, isIntegrationConfigured, managedSwaggerUrl, resolvePublicField, selectedApiKeysOf };
