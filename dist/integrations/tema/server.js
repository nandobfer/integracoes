import { defineIntegrationServer } from "../../server/adapter.js";
import { DomainError, failResponse, loggerFor, okResponse, parseBody, recordAudit, route } from "../../server/services.js";
import { warnResult } from "../../server/tester.js";
import { DEFAULT_THEME_MODE, isThemeModePreference } from "./mode.js";
import { TEMA_INTEGRATION_ID, THEME_ASSET_MAX_BYTES, THEME_ASSET_TYPES, themeAssetUrl, themeColorSchema, themeDefaultModeSchema, } from "./index.js";
let configured = null;
function options() {
    if (!configured)
        throw new Error("@nandobfer/integracoes/tema: registre temaServer({ ... }) no runtime");
    return configured;
}
const log = () => loggerFor({ integrationId: TEMA_INTEGRATION_ID });
const errorText = (error) => (error instanceof Error ? error.message : String(error));
export const THEME_CONFLICT_MESSAGE = "O tema foi alterado por outra pessoa. Recarregue e revise antes de salvar.";
export const THEME_MODE_CONFLICT_MESSAGE = "O modo padrão foi alterado por outra pessoa. Recarregue e revise antes de salvar.";
/** O app oferece o modo padrão? (o store sabe gravá-lo) */
const supportsDefaultMode = (app) => typeof app.store.writeDefaultMode === "function";
/** Modo padrão vigente: o salvo, senão o de fábrica do app. */
function defaultModeOf(app, doc) {
    return isThemeModePreference(doc?.modoPadrao) ? doc.modoPadrao : (app.defaultMode ?? DEFAULT_THEME_MODE);
}
function versionsOf(doc) {
    const versions = {};
    for (const asset of options().assets) {
        const stored = doc?.assets?.[asset.id];
        if (stored?.key)
            versions[asset.id] = new Date(stored.atualizadoEm).toISOString();
    }
    return versions;
}
export async function getThemeSettings() {
    const app = options();
    const doc = await app.store.read();
    const versions = versionsOf(doc);
    const assets = Object.fromEntries(app.assets.map((asset) => [asset.id, { url: themeAssetUrl(asset, app.assets, versions, app.assetRoute), personalizado: Boolean(versions[asset.id]), atualizadoEm: versions[asset.id] ?? null }]));
    const settings = { primaria: doc?.primaria ?? null, version: doc?.version ?? 0, assets };
    if (supportsDefaultMode(app)) {
        settings.modoPadrao = defaultModeOf(app, doc);
        settings.modoVersion = doc?.modoVersion ?? 0;
    }
    return settings;
}
/** Arquivo enviado (`null` = vale o padrão de fábrica), para a rota pública do app. */
export async function getThemeAssetFile(asset) {
    const stored = (await options().store.read())?.assets?.[asset];
    return stored?.key ? { key: stored.key, contentType: stored.contentType } : null;
}
async function notify(version) {
    try {
        await options().onThemeChanged?.(version);
    }
    catch (error) {
        log().warn({ err: errorText(error) }, "[tema] Falha ao avisar a mudança do tema em tempo real");
    }
}
const audit = (actorId, antes, depois) => recordAudit({ userId: actorId, entidade: options().auditEntity ?? "Tema", entidadeId: options().auditEntityId ?? TEMA_INTEGRATION_ID, acao: "ATUALIZAR", antes, depois });
/** Troca a cor primária (`null` = cor de fábrica). Versão otimista: 409 quando outra pessoa salvou antes. */
export async function updateThemeColor(input, actorId) {
    const app = options();
    const before = await app.store.read();
    const currentVersion = before?.version ?? 0;
    if (currentVersion !== input.version)
        throw new DomainError(409, THEME_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    if (!(await app.store.writeColor(input.primaria, input.version, actorId)))
        throw new DomainError(409, THEME_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    const version = currentVersion + 1;
    await audit(actorId, { primaria: before?.primaria ?? null }, { primaria: input.primaria });
    log().info({ by: actorId, primaria: input.primaria }, "[tema] Cor primária alterada");
    await notify(version);
    return { primaria: input.primaria, version };
}
/**
 * Troca o modo padrão do app (vale para quem ainda não escolheu Claro/Escuro no próprio navegador). Versão otimista
 * própria: 409 quando outra pessoa salvou antes; a versão da cor não muda.
 */
export async function updateThemeDefaultMode(input, actorId) {
    const app = options();
    if (!app.store.writeDefaultMode)
        throw new DomainError(404, "Modo padrão indisponível neste app", "NOT_SUPPORTED");
    const before = await app.store.read();
    const currentVersion = before?.modoVersion ?? 0;
    if (currentVersion !== input.version)
        throw new DomainError(409, THEME_MODE_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    if (!(await app.store.writeDefaultMode(input.modoPadrao, input.version, actorId)))
        throw new DomainError(409, THEME_MODE_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    const modoVersion = currentVersion + 1;
    await audit(actorId, { modoPadrao: defaultModeOf(app, before) }, { modoPadrao: input.modoPadrao });
    log().info({ by: actorId, modoPadrao: input.modoPadrao }, "[tema] Modo padrão alterado");
    await notify(before?.version ?? 0);
    return { modoPadrao: input.modoPadrao, modoVersion };
}
async function saveAsset(asset, value, actorId) {
    const app = options();
    const previous = (await app.store.read())?.assets?.[asset] ?? null;
    await app.store.writeAsset(asset, value, actorId);
    if (previous?.key && previous.key !== value?.key) {
        await app.files.remove(previous.key).catch((error) => log().warn({ err: errorText(error), key: previous.key }, "[tema] Arquivo antigo não removido do storage"));
    }
    await audit(actorId, { [asset]: previous?.key ?? null }, { [asset]: value?.key ?? null });
    log().info({ by: actorId, asset, key: value?.key ?? null }, value ? "[tema] Arquivo de marca enviado" : "[tema] Arquivo de marca restaurado ao padrão");
    const settings = await getThemeSettings();
    await notify(settings.version);
    return settings;
}
function assetInfo(asset) {
    const info = options().assets.find((item) => item.id === asset);
    if (!info)
        throw new DomainError(404, "Arquivo de marca desconhecido", "UNKNOWN_ASSET");
    return info;
}
/** Envia um arquivo de marca (PNG/JPG/SVG/WEBP até 1 MB) para `<prefixo>/{arquivo}-{timestamp}.{ext}`. */
export async function uploadThemeAsset(asset, file, actorId) {
    const info = assetInfo(asset);
    const extension = THEME_ASSET_TYPES[file.type];
    if (!extension)
        throw new DomainError(400, "Formato não suportado: envie PNG, JPG, SVG ou WEBP", "INVALID_ASSET");
    if (file.size > THEME_ASSET_MAX_BYTES)
        throw new DomainError(400, `${info.label}: o arquivo deve ter no máximo 1 MB`, "INVALID_ASSET");
    const key = `${options().keyPrefix ?? "platform/brand"}/${asset}-${Date.now()}.${extension}`;
    await options().files.upload(key, Buffer.from(await file.arrayBuffer()), file.type);
    return saveAsset(asset, { key, contentType: file.type, atualizadoEm: new Date() }, actorId);
}
/** Volta o arquivo ao padrão de fábrica (apaga o enviado do storage). */
export async function resetThemeAsset(asset, actorId) {
    assetInfo(asset);
    return saveAsset(asset, null, actorId);
}
/** Teste: documento do tema legível e os arquivos enviados alcançáveis no storage. */
export const testTema = async ({ emit }) => {
    const settings = await getThemeSettings();
    emit("success", `Cor primária: ${settings.primaria ?? "a de fábrica"}`);
    if (settings.modoPadrao)
        emit("success", `Modo padrão: ${THEME_MODE_LABEL[settings.modoPadrao]}`);
    const sent = Object.keys(settings.assets).filter((asset) => settings.assets[asset].personalizado);
    if (!sent.length) {
        emit("success", "Logos e ícones de fábrica");
        return "Tema da plataforma carregado";
    }
    const missing = [];
    for (const asset of sent) {
        const file = await getThemeAssetFile(asset);
        if (!file)
            continue;
        emit("step", `HEAD do arquivo ${asset}`);
        const found = await options().files.exists(file.key).catch(() => false);
        if (!found)
            missing.push(asset);
    }
    if (missing.length)
        return warnResult(`Arquivo(s) de marca não encontrado(s) no storage: ${missing.join(", ")} (a tela usa o de fábrica)`);
    emit("success", `${sent.length} arquivo(s) de marca enviados e alcançáveis; os demais seguem o padrão de fábrica`);
    return "Tema da plataforma carregado";
};
const actorOf = (context) => context.actor.id;
const THEME_MODE_LABEL = { light: "Claro", dark: "Escuro", system: "Padrão do sistema" };
/** Rota do modo padrão: só existe quando o store sabe gravá-lo. */
export const TEMA_MODE_ROUTE = route("PATCH", "tema/mode", async (context) => {
    const body = await parseBody(context.request, themeDefaultModeSchema);
    if (!body.ok)
        return body.response;
    return okResponse(await updateThemeDefaultMode(body.data, actorOf(context)));
});
export const TEMA_ROUTES = [
    route("GET", "tema/settings", async () => okResponse(await getThemeSettings())),
    route("PATCH", "tema/settings", async (context) => {
        const body = await parseBody(context.request, themeColorSchema);
        if (!body.ok)
            return body.response;
        return okResponse(await updateThemeColor(body.data, actorOf(context)));
    }),
    route("POST", "tema/assets/:asset", async (context) => {
        assetInfo(context.params.asset);
        const form = await context.request.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File))
            return failResponse(400, 'Envie o arquivo no campo "file"', "MISSING_FILE");
        return okResponse(await uploadThemeAsset(context.params.asset, file, actorOf(context)));
    }),
    route("DELETE", "tema/assets/:asset", async (context) => okResponse(await resetThemeAsset(context.params.asset, actorOf(context)))),
];
export function temaServer(extension) {
    const { store, files, assets, assetRoute, keyPrefix, auditEntity, auditEntityId, onThemeChanged, defaultMode, ...rest } = extension;
    configured = { store, files, assets, assetRoute, keyPrefix, auditEntity, auditEntityId, onThemeChanged, defaultMode };
    const modeRoutes = supportsDefaultMode(configured) ? [TEMA_MODE_ROUTE] : [];
    return defineIntegrationServer({ id: TEMA_INTEGRATION_ID, tester: testTema, ...rest, routes: [...TEMA_ROUTES, ...modeRoutes, ...(rest.routes ?? [])] });
}
