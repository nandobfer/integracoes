import type { CronJobDeclaration } from "./crons"
import type { IntegrationSource, PublicFieldDef, SecretFieldDef } from "./fields"

/**
 * Contrato de adaptador — parte PURA (serializável, usada pela tela e pelo servidor).
 *
 * Toda integração, da biblioteca ou do app, é descrita por este mesmo formato. A parte de servidor
 * (`defineIntegrationServer`, em `@nandobfer/integracoes/server`) e a de cliente
 * (`defineIntegrationClient`, em `@nandobfer/integracoes/react`) completam o adaptador pelo `id`
 * (ou pelo `kind`, nas integrações criadas em tempo de execução).
 */

/** Explorador da documentação: campo público com a URL base; a autenticação é montada no servidor. */
export interface ExplorerAdapterDef {
    /** Campo público com a URL base; `"internal"` usa a URL interna da própria aplicação. */
    readonly baseUrlField: string
    /** Usa só a origem do campo (ex.: a URL salva aponta para um endpoint específico). */
    readonly originOnly?: boolean
    /** Resumo exibido no explorador (nunca o valor da credencial). */
    readonly authLabel: string
}

/** `baseUrlField` especial: URL interna da aplicação. */
export const EXPLORER_INTERNAL_BASE_URL = "internal"

/** Chaves de permissão opacas (o app decide o que significam; ex.: chaves do perfix no Zaturno). */
export interface IntegrationPermissions {
    readonly view?: string
    readonly edit?: string
    readonly explore?: string
    readonly test?: string
    readonly logs?: string
}

export type IntegrationStatusKind = "active" | "in-development"

export interface IntegrationDefinition {
    readonly id: string
    /** Família da integração (ex.: `ai-custom-provider`): liga a parte de cliente às integrações criadas em tempo de execução. */
    readonly kind?: string
    readonly name: string
    /** Uma linha, curta — a tabela trunca o excedente. */
    readonly description: string
    /** Origem do adaptador. As definições da biblioteca saem com `library`; sem o campo, vale `app` (próprio). */
    readonly source?: IntegrationSource
    /**
     * Ícone da integração (serializável): o nome de um ícone registrado no `IntegrationsProvider` (`icons`) ou a URL
     * de uma imagem (`https://…`, `/…` ou `data:`). Sem ícone, a lista e o cabeçalho mostram só o nome.
     */
    readonly icon?: string
    /**
     * Posição na lista: menores primeiro. Sem `order`, a integração vem depois das ordenadas, na ordem em que foi
     * registrada (empates também mantêm a ordem do registro).
     */
    readonly order?: number
    /** `in-development`: só a linha informativa na lista, sem configuração, teste, debug nem ações. */
    readonly status?: IntegrationStatusKind
    /**
     * Integração-filha: some da lista principal e aparece dentro da página da mãe (ex.: provedores
     * de IA dentro de "Provedores de IA"). O voltar da página leva à mãe.
     */
    readonly parent?: string
    /** Caminho próprio, relativo à base da central (ex.: `ia/gemini`, `clientes`). Padrão: o `id`. */
    readonly path?: string
    /**
     * Caminhos antigos, relativos à base, que redirecionam para `path` (ex.: `orcamentos`). Terminado em `*`, vale como
     * prefixo do último segmento e o que casou é mantido depois do `path` (ex.: `ia/custom-*` leva `ia/custom-x/modelos`
     * a `provedores-ia/custom-x/modelos`).
     */
    readonly legacyPaths?: readonly string[]
    /**
     * Integração hospedada como aba da página da mãe (exige `parent`): não tem página própria. O caminho dela vira
     * `<caminho da mãe>?aba=<hostTab>`, e o caminho próprio (o `id`), os subcaminhos e os `legacyPaths` redirecionam
     * para lá. Ex.: a PTAX e o models.dev como abas de "Provedores de IA". O parâmetro é o `?aba=` padrão
     * (`HOST_TAB_PARAM`): apps com roteador de abas no caminho tratam o redirecionamento por conta própria.
     */
    readonly hostTab?: string
    readonly explorer?: ExplorerAdapterDef
    /** Documentação servida pela própria aplicação: caminho relativo à URL interna (travada na tela). */
    readonly managedSwaggerPath?: string
    /** Documentação padrão publicada pelo serviço externo: campo com a URL base + caminho (editável). */
    readonly defaultSwagger?: { readonly baseUrlField: string; readonly path: string }
    /**
     * Card "Documentação da API" (URL do Swagger e explorador). `false`: a integração não tem API para documentar e o
     * card some de todos os editores; o `swaggerUrl` gravado continua intacto. Sem o campo, vale o critério de
     * `hasApiDocs` (sem `permissions`, sempre; com `permissions`, só com `explore`).
     */
    readonly apiDocs?: boolean
    /** Pusher não retransmite os próprios logs de debug (recursão). */
    readonly streamsDebugOverPusher: boolean
    readonly publicFields: readonly PublicFieldDef[]
    readonly secretFields: readonly SecretFieldDef[]
    readonly permissions?: IntegrationPermissions
    /** Rotinas internas que esta integração declara para o agendador (aparecem em Crons). */
    readonly cronJobs?: readonly CronJobDeclaration[]
}

/** Parâmetro da URL com a aba ativa da página de uma integração (o mesmo `TAB_PARAM` da interface). */
export const HOST_TAB_PARAM = "aba"

/** A integração é exibida como aba da página da mãe (sem página própria). */
export function isHostedIntegration(definition: Pick<IntegrationDefinition, "parent" | "hostTab">): definition is Pick<IntegrationDefinition, "parent" | "hostTab"> & { parent: string; hostTab: string } {
    return Boolean(definition.parent && definition.hostTab)
}

export function defineIntegration<const D extends IntegrationDefinition>(definition: D): D {
    return definition
}

/** Definição publicada pela biblioteca (uso interno): marca a origem `library`. */
export function defineLibraryIntegration<const D extends IntegrationDefinition>(definition: D): D & { readonly source: "library" } {
    return { ...definition, source: "library" }
}

/** Origem efetiva da definição (`app` quando não declarada). */
export function integrationSource(definition: Pick<IntegrationDefinition, "id" | "source">): IntegrationSource {
    return definition.source ?? "app"
}

/** Acrescenta ou troca partes de uma definição existente (ex.: campos extras de um app), sem copiá-la. */
export function extendDefinition<D extends IntegrationDefinition>(definition: D, extension: Partial<Omit<IntegrationDefinition, "id">>): D {
    return {
        ...definition,
        ...extension,
        publicFields: extension.publicFields ?? definition.publicFields,
        secretFields: extension.secretFields ?? definition.secretFields,
        cronJobs: [...(definition.cronJobs ?? []), ...(extension.cronJobs ?? [])],
    }
}

/** Ativável: tem o campo público `active`. Desativada, fica fora do teste periódico e das suas rotinas. */
export function isActivatable(definition: Pick<IntegrationDefinition, "publicFields">): boolean {
    return definition.publicFields.some((field) => field.key === "active")
}

/** URL da documentação padrão (`defaultSwagger`) a partir dos valores públicos; `undefined` sem a URL base. */
export function defaultSwaggerUrl(definition: Pick<IntegrationDefinition, "defaultSwagger">, values: Record<string, unknown>): string | undefined {
    if (!definition.defaultSwagger) return undefined
    const base = values[definition.defaultSwagger.baseUrlField]
    if (typeof base !== "string" || !base.trim()) return undefined
    return `${base.trim().replace(/\/+$/, "")}${definition.defaultSwagger.path}`
}

/** Descrição do campo "Documentação Swagger (OpenAPI)", comum a todas as integrações. */
export const SWAGGER_URL_DESCRIPTION =
    "URL de uma documentação OpenAPI 3.x (JSON): a especificação (ex.: /openapi.json) ou a página do Swagger UI que a publica (ex.: /docs). Outros formatos não são aceitos."

export function integrationDebugChannel(id: string): string {
    return `private-integration-${id}`
}

export const INTEGRATION_DEBUG_CHANNEL_PREFIX = "private-integration-"
export const INTEGRATION_DEBUG_EVENT = "debug-log"

/**
 * Início/fim de um teste de conexão (manual ou automático), no mesmo canal privado do debug.
 * Payload: `IntegrationStatusEvent`.
 */
export const INTEGRATION_STATUS_EVENT = "status-updated"

/** Identificador de uma integração (livre: cada app registra os seus). */
export type IntegrationId = string

/** Sinônimo de `IntegrationDefinition`. */
export type IntegrationDef = IntegrationDefinition
