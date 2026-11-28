/**
 * Configuração pura do subpath `/ia`, chamada pelo app no módulo do registro (vale no servidor e no
 * navegador): o nome do app nos textos ("Uso originado pelo <app>") e os rótulos das origens de
 * consumo (features e agentes próprios do app).
 */
let appName = "app";
export const AI_CONSUMPTION_ORIGIN_LABELS = {};
const DEFAULT_USER_AGENT = { name: "integracoes", url: "https://github.com/nandobfer/integracoes" };
let userAgent = DEFAULT_USER_AGENT;
/** `User-Agent` do app para um provedor (ex.: `Opex (opencode-go; +https://github.com/nandobfer/opex)`). */
export function aiUserAgent(product) {
    return `${userAgent.name} (${product}${userAgent.url ? `; +${userAgent.url}` : ""})`;
}
const keyRingNotes = {};
export function aiKeyRingNote(provider) {
    return keyRingNotes[provider];
}
export function configureIa(config) {
    if (config.appName)
        appName = config.appName;
    if (config.originLabels)
        Object.assign(AI_CONSUMPTION_ORIGIN_LABELS, config.originLabels);
    if (config.keyRingNotes)
        Object.assign(keyRingNotes, config.keyRingNotes);
    if (config.userAgent)
        userAgent = { name: config.userAgent.name.trim() || DEFAULT_USER_AGENT.name, url: config.userAgent.url?.trim() || undefined };
}
export function aiAppName() {
    return appName;
}
export function aiConsumptionOriginLabel(origin) {
    return AI_CONSUMPTION_ORIGIN_LABELS[origin] ?? origin;
}
