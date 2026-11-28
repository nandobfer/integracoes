/**
 * Campos de uma integração: públicos (visíveis e editáveis na tela) e privados (segredos cifrados).
 * Módulo PURO: a tela usa as mesmas definições para desenhar o formulário e o servidor para validar,
 * resolver padrões e decidir o que cifrar.
 */

import type { CronJobConfig } from "./crons"

/** Origem do adaptador: publicado na biblioteca ou só do app ("próprio"). */
export type IntegrationSource = "library" | "app"

export const INTEGRATION_SOURCE_LABELS: Record<IntegrationSource, string> = {
    library: "Biblioteca",
    app: "Próprio",
}

/**
 * Valores que todo documento novo de `integration_configs` continua gravando. O app não usa mais o
 * ambiente nem o modo debug (o debug é sempre ativo), mas versões anteriores que leem o mesmo banco
 * exigem `environment` no schema delas: os campos ficam só por compatibilidade.
 */
export const LEGACY_DOC_DEFAULTS = { environment: "externo", debugMode: false } as const

/**
 * `token`: texto visível com ações Copiar e Gerar novo token (ex.: token entregue a clientes).
 * `textarea`: texto longo (até 2000 caracteres). `select`: um dos `options` em lista suspensa.
 * `segmented`: um dos `options` em botões lado a lado (poucas opções, ex.: Cluster | Host).
 */
export type PublicFieldKind = "text" | "url" | "number" | "boolean" | "token" | "textarea" | "select" | "segmented" | "cron-jobs"

/**
 * Card que desenha o campo. Sem grupo, o campo aparece em "Campos públicos"/"Campos privados".
 * `card`: campo gravado SOMENTE pela rota de um card próprio da integração — fica fora do
 * detalhe e do PATCH genérico.
 */
export type FieldGroup = "card"

export interface FieldOption {
    readonly value: string
    readonly label: string
}

/** Campo exibido (e exigido) só quando outro campo público tem o valor indicado. */
export interface FieldCondition {
    readonly field: string
    readonly equals: string
}

export type PublicFieldValue = string | number | boolean | CronJobConfig[]

export interface PublicFieldDef {
    readonly key: string
    readonly label: string
    readonly description?: string
    readonly kind: PublicFieldKind
    /** Variáveis de ambiente legadas, em ordem de preferência. */
    readonly env?: readonly string[]
    readonly defaultValue?: PublicFieldValue
    readonly placeholder?: string
    readonly unit?: string
    readonly min?: number
    readonly max?: number
    readonly required?: boolean
    /** Somente `select` e `segmented`. */
    readonly options?: readonly FieldOption[]
    readonly group?: FieldGroup
    /**
     * Sem condição, o campo sempre aparece. Com condição, some da tela quando ela não vale e o
     * valor salvo é preservado (volta a valer quando a condição volta a ser verdadeira).
     */
    readonly visibleWhen?: FieldCondition
    /** Somente `url`: aceita só a origem (`esquema://host:porta`), sem caminho. */
    readonly urlOriginOnly?: boolean
    /**
     * Somente `url`: endereços do navegador para o Pusher/Soketi, um ou mais (separados por vírgula),
     * cada um com caminho opcional; o cliente usa o que combina com o host da página.
     */
    readonly pusherClientUrls?: boolean
}

export interface SecretFieldDef {
    readonly key: string
    readonly label: string
    readonly description?: string
    readonly env?: readonly string[]
    readonly required?: boolean
    readonly group?: FieldGroup
    /** Valor de várias linhas (ex.: chave privada SSH): a tela usa área de texto mascarada. */
    readonly multiline?: boolean
    /**
     * Segredo resolvido do **chaveiro** da integração (várias chaves nomeadas, a principal),
     * não de `secretValues`. Gerenciado só pelas rotas de chaves; o PATCH genérico o recusa.
     */
    readonly keyRing?: boolean
    /**
     * Somente `keyRing`: chaveiro sem chave principal (rodízio). O valor é o da primeira chave **em uso**
     * (`selectedApiKeyIds`, na ordem de cadastro) que decifra; sem nenhuma chave cadastrada, cai no ambiente (`env`).
     * Com chaves cadastradas e nenhuma em uso, o segredo fica vazio (o ambiente não substitui uma escolha feita no
     * chaveiro). Sem a opção, vale a chave principal (`activeApiKeyId`).
     */
    readonly keyRingRotation?: boolean
    /**
     * Gravado SOMENTE pela configuração automática da própria integração (ex.: token emitido pelo
     * app): fica fora do PATCH genérico e da tela de segredos. Equivale a `group: "card"` sem card.
     */
    readonly managed?: boolean
    /** Obrigatório só quando um campo público tem o valor indicado. */
    readonly requiredWhen?: FieldCondition
}

/** Campos gravados só pela rota do próprio card ou pela configuração automática (fora do detalhe e do PATCH genérico). */
export const isCardManagedField = (field: { group?: FieldGroup; managed?: boolean }) => field.group === "card" || field.managed === true

/** Valor de um campo para a condição: vazio cai no default do campo controlador. */
function conditionValue(fields: readonly PublicFieldDef[], values: Record<string, unknown>, key: string): string {
    const raw = values[key]
    if (raw !== undefined && raw !== null && raw !== "") return String(raw)
    const controller = fields.find((field) => field.key === key)
    return controller?.defaultValue === undefined ? "" : String(controller.defaultValue)
}

export function isConditionMet(condition: FieldCondition | undefined, fields: readonly PublicFieldDef[], values: Record<string, unknown>): boolean {
    if (!condition) return true
    return conditionValue(fields, values, condition.field) === condition.equals
}

/** O campo aparece (e vale) com os valores informados? */
export function isPublicFieldVisible(field: PublicFieldDef, fields: readonly PublicFieldDef[], values: Record<string, unknown>): boolean {
    return isConditionMet(field.visibleWhen, fields, values)
}

/**
 * Campo condicional obrigatório que ficaria vazio com os valores informados. Só olha campos com
 * `visibleWhen` e só quando a mudança (`touched`) toca o campo ou o seu controlador — assim trocar
 * o modo sem preencher o campo exigido é recusado, sem travar edições alheias em configurações
 * antigas.
 */
export function findMissingConditionalField(fields: readonly PublicFieldDef[], values: Record<string, unknown>, touched: readonly string[]): PublicFieldDef | undefined {
    return fields.find((field) => {
        if (!field.required || !field.visibleWhen) return false
        if (!touched.includes(field.key) && !touched.includes(field.visibleWhen.field)) return false
        if (!isPublicFieldVisible(field, fields, values)) return false
        const value = values[field.key]
        return value === undefined || value === null || String(value).trim() === ""
    })
}
