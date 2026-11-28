/**
 * Configuração pura do subpath `/ia`, chamada pelo app no módulo do registro (vale no servidor e no
 * navegador): o nome do app nos textos ("Uso originado pelo <app>") e os rótulos das origens de
 * consumo (features e agentes próprios do app).
 */

let appName = "app"

export const AI_CONSUMPTION_ORIGIN_LABELS: Record<string, string> = {}

export interface IaConfig {
    /** Nome do app nos textos da tela (ex.: "Opex"). */
    appName?: string
    /** Rótulo de cada origem de consumo (`origin` gravado no consumo → texto da tabela "Recurso"). */
    originLabels?: Record<string, string>
    /** Aviso extra no card "Chaves de API" de um provedor (ex.: "O Engramind recebe a chave principal"). */
    keyRingNotes?: Record<string, string>
    /**
     * Identidade do app no `User-Agent` das chamadas ao OpenCode Go e ao Command Code (eles exigem um
     * `User-Agent` próprio de cada cliente). Sem ela vale a identidade neutra da biblioteca.
     */
    userAgent?: { name: string; url?: string }
}

const DEFAULT_USER_AGENT = { name: "integracoes", url: "https://github.com/nandobfer/integracoes" }
let userAgent: { name: string; url?: string } = DEFAULT_USER_AGENT

/** `User-Agent` do app para um provedor (ex.: `Opex (opencode-go; +https://github.com/nandobfer/opex)`). */
export function aiUserAgent(product: "opencode-go" | "command-code"): string {
    return `${userAgent.name} (${product}${userAgent.url ? `; +${userAgent.url}` : ""})`
}

const keyRingNotes: Record<string, string> = {}

export function aiKeyRingNote(provider: string): string | undefined {
    return keyRingNotes[provider]
}

export function configureIa(config: IaConfig): void {
    if (config.appName) appName = config.appName
    if (config.originLabels) Object.assign(AI_CONSUMPTION_ORIGIN_LABELS, config.originLabels)
    if (config.keyRingNotes) Object.assign(keyRingNotes, config.keyRingNotes)
    if (config.userAgent) userAgent = { name: config.userAgent.name.trim() || DEFAULT_USER_AGENT.name, url: config.userAgent.url?.trim() || undefined }
}

export function aiAppName(): string {
    return appName
}

export function aiConsumptionOriginLabel(origin: string): string {
    return AI_CONSUMPTION_ORIGIN_LABELS[origin] ?? origin
}
