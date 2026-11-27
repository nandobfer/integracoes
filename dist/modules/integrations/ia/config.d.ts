/**
 * Configuração pura do subpath `/ia`, chamada pelo app no módulo do registro (vale no servidor e no
 * navegador): o nome do app nos textos ("Uso originado pelo <app>") e os rótulos das origens de
 * consumo (features e agentes próprios do app).
 */
declare const AI_CONSUMPTION_ORIGIN_LABELS: Record<string, string>;
interface IaConfig {
    /** Nome do app nos textos da tela (ex.: "Opex"). */
    appName?: string;
    /** Rótulo de cada origem de consumo (`origin` gravado no consumo → texto da tabela "Recurso"). */
    originLabels?: Record<string, string>;
    /** Aviso extra no card "Chaves de API" de um provedor (ex.: "O Engramind recebe a chave principal"). */
    keyRingNotes?: Record<string, string>;
}
declare function aiKeyRingNote(provider: string): string | undefined;
declare function configureIa(config: IaConfig): void;
declare function aiAppName(): string;
declare function aiConsumptionOriginLabel(origin: string): string;

export { AI_CONSUMPTION_ORIGIN_LABELS, type IaConfig, aiAppName, aiConsumptionOriginLabel, aiKeyRingNote, configureIa };
