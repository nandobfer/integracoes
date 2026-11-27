/**
 * Configuração pura do subpath `/ia`, chamada pelo app no módulo do registro (vale no servidor e no
 * navegador): o nome do app nos textos ("Uso originado pelo <app>") e os rótulos das origens de
 * consumo (features e agentes próprios do app).
 */
let appName = "app";
export const AI_CONSUMPTION_ORIGIN_LABELS = {};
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
}
export function aiAppName() {
    return appName;
}
export function aiConsumptionOriginLabel(origin) {
    return AI_CONSUMPTION_ORIGIN_LABELS[origin] ?? origin;
}
