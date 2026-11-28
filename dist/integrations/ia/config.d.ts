/**
 * Configuração pura do subpath `/ia`, chamada pelo app no módulo do registro (vale no servidor e no
 * navegador): o nome do app nos textos ("Uso originado pelo <app>") e os rótulos das origens de
 * consumo (features e agentes próprios do app).
 */
export declare const AI_CONSUMPTION_ORIGIN_LABELS: Record<string, string>;
export interface IaConfig {
    /** Nome do app nos textos da tela (ex.: "Opex"). */
    appName?: string;
    /** Rótulo de cada origem de consumo (`origin` gravado no consumo → texto da tabela "Recurso"). */
    originLabels?: Record<string, string>;
    /** Aviso extra no card "Chaves de API" de um provedor (ex.: "O Engramind recebe a chave principal"). */
    keyRingNotes?: Record<string, string>;
    /**
     * Identidade do app no `User-Agent` das chamadas ao OpenCode Go e ao Command Code (eles exigem um
     * `User-Agent` próprio de cada cliente). Sem ela vale a identidade neutra da biblioteca.
     */
    userAgent?: {
        name: string;
        url?: string;
    };
}
/** `User-Agent` do app para um provedor (ex.: `Opex (opencode-go; +https://github.com/nandobfer/opex)`). */
export declare function aiUserAgent(product: "opencode-go" | "command-code"): string;
export declare function aiKeyRingNote(provider: string): string | undefined;
export declare function configureIa(config: IaConfig): void;
export declare function aiAppName(): string;
export declare function aiConsumptionOriginLabel(origin: string): string;
