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
}

const keyRingNotes: Record<string, string> = {}

export function aiKeyRingNote(provider: string): string | undefined {
    return keyRingNotes[provider]
}

export function configureIa(config: IaConfig): void {
    if (config.appName) appName = config.appName
    if (config.originLabels) Object.assign(AI_CONSUMPTION_ORIGIN_LABELS, config.originLabels)
    if (config.keyRingNotes) Object.assign(keyRingNotes, config.keyRingNotes)
}

export function aiAppName(): string {
    return appName
}

export function aiConsumptionOriginLabel(origin: string): string {
    return AI_CONSUMPTION_ORIGIN_LABELS[origin] ?? origin
}
