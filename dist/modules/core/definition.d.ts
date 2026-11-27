import { CronJobDeclaration } from './crons.js';
import { IntegrationEnvironment, PublicFieldDef, SecretFieldDef } from './fields.js';
import './schedule.js';

/**
 * Contrato de adaptador — parte PURA (serializável, usada pela tela e pelo servidor).
 *
 * Toda integração, da biblioteca ou do app, é descrita por este mesmo formato. A parte de servidor
 * (`defineIntegrationServer`, em `@nandobfer/integracoes/server`) e a de cliente
 * (`defineIntegrationClient`, em `@nandobfer/integracoes/react`) completam o adaptador pelo `id`
 * (ou pelo `kind`, nas integrações criadas em tempo de execução).
 */
/** Explorador da documentação: campo público com a URL base; a autenticação é montada no servidor. */
interface ExplorerAdapterDef {
    /** Campo público com a URL base; `"internal"` usa a URL interna da própria aplicação. */
    readonly baseUrlField: string;
    /** Usa só a origem do campo (ex.: a URL salva aponta para um endpoint específico). */
    readonly originOnly?: boolean;
    /** Resumo exibido no explorador (nunca o valor da credencial). */
    readonly authLabel: string;
}
/** `baseUrlField` especial: URL interna da aplicação. */
declare const EXPLORER_INTERNAL_BASE_URL = "internal";
/** Chaves de permissão opacas (o app decide o que significam; ex.: chaves do perfix no Zaturno). */
interface IntegrationPermissions {
    readonly view?: string;
    readonly edit?: string;
    readonly explore?: string;
    readonly test?: string;
    readonly logs?: string;
}
type IntegrationStatusKind = "active" | "in-development";
interface IntegrationDefinition {
    readonly id: string;
    /** Família da integração (ex.: `ai-custom-provider`): liga a parte de cliente às integrações criadas em tempo de execução. */
    readonly kind?: string;
    readonly name: string;
    /** Uma linha, curta — a tabela trunca o excedente. */
    readonly description: string;
    readonly defaultEnvironment: IntegrationEnvironment;
    /** `in-development`: só a linha informativa na lista, sem configuração, teste, debug nem ações. */
    readonly status?: IntegrationStatusKind;
    /**
     * Integração-filha: some da lista principal e aparece dentro da página da mãe (ex.: provedores
     * de IA dentro de "Inteligência Artificial"). O voltar da página leva à mãe.
     */
    readonly parent?: string;
    /** Caminho próprio, relativo à base da central (ex.: `ia/gemini`, `clientes`). Padrão: o `id`. */
    readonly path?: string;
    /** Caminhos antigos, relativos à base, que redirecionam para `path` (ex.: `orcamentos`). */
    readonly legacyPaths?: readonly string[];
    readonly explorer?: ExplorerAdapterDef;
    /** Documentação servida pela própria aplicação: caminho relativo à URL interna (travada na tela). */
    readonly managedSwaggerPath?: string;
    /** Documentação padrão publicada pelo serviço externo: campo com a URL base + caminho (editável). */
    readonly defaultSwagger?: {
        readonly baseUrlField: string;
        readonly path: string;
    };
    /** Variáveis legadas que ligavam o debug antes da tela. */
    readonly debugEnv?: readonly string[];
    /** Pusher não retransmite os próprios logs de debug (recursão). */
    readonly streamsDebugOverPusher: boolean;
    readonly publicFields: readonly PublicFieldDef[];
    readonly secretFields: readonly SecretFieldDef[];
    readonly permissions?: IntegrationPermissions;
    /** Rotinas internas que esta integração declara para o agendador (aparecem em Crons). */
    readonly cronJobs?: readonly CronJobDeclaration[];
}
declare function defineIntegration<const D extends IntegrationDefinition>(definition: D): D;
/** Acrescenta ou troca partes de uma definição existente (ex.: campos extras de um app), sem copiá-la. */
declare function extendDefinition<D extends IntegrationDefinition>(definition: D, extension: Partial<Omit<IntegrationDefinition, "id">>): D;
/** Ativável: tem o campo público `active`. Desativada, fica fora do teste periódico e das suas rotinas. */
declare function isActivatable(definition: Pick<IntegrationDefinition, "publicFields">): boolean;
/** URL da documentação padrão (`defaultSwagger`) a partir dos valores públicos; `undefined` sem a URL base. */
declare function defaultSwaggerUrl(definition: Pick<IntegrationDefinition, "defaultSwagger">, values: Record<string, unknown>): string | undefined;
/** Descrição do campo "Documentação Swagger (OpenAPI)", comum a todas as integrações. */
declare const SWAGGER_URL_DESCRIPTION = "URL de uma documenta\u00E7\u00E3o OpenAPI 3.x (JSON): a especifica\u00E7\u00E3o (ex.: /openapi.json) ou a p\u00E1gina do Swagger UI que a publica (ex.: /docs). Outros formatos n\u00E3o s\u00E3o aceitos.";
declare function integrationDebugChannel(id: string): string;
declare const INTEGRATION_DEBUG_CHANNEL_PREFIX = "private-integration-";
declare const INTEGRATION_DEBUG_EVENT = "debug-log";
/**
 * Início/fim de um teste de conexão (manual ou automático), no mesmo canal privado do debug.
 * Payload: `IntegrationStatusEvent`.
 */
declare const INTEGRATION_STATUS_EVENT = "status-updated";
/** Identificador de uma integração (livre: cada app registra os seus). */
type IntegrationId = string;
/** Sinônimo de `IntegrationDefinition`. */
type IntegrationDef = IntegrationDefinition;

export { EXPLORER_INTERNAL_BASE_URL, type ExplorerAdapterDef, INTEGRATION_DEBUG_CHANNEL_PREFIX, INTEGRATION_DEBUG_EVENT, INTEGRATION_STATUS_EVENT, type IntegrationDef, type IntegrationDefinition, type IntegrationId, type IntegrationPermissions, type IntegrationStatusKind, SWAGGER_URL_DESCRIPTION, defaultSwaggerUrl, defineIntegration, extendDefinition, integrationDebugChannel, isActivatable };
