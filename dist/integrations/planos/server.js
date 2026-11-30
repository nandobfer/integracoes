import { integrationDebugChannel } from "../../core/definition.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { hasRuntime, runtime } from "../../server/runtime.js";
import { DomainError, okResponse, parseBody, recordAudit, route } from "../../server/services.js";
import { moduleLogger } from "../shared/module-log.js";
import { PLANOS_INTEGRATION_ID, PLANS_CONFLICT_MESSAGE, PLANS_UPDATED_EVENT } from "./index.js";
let configured = null;
/** Registra as opções do módulo (o adaptador `planosServer` também registra). A lista pública não precisa da central. */
export function configurePlanosServer(options) {
    configured = options;
}
function options() {
    if (!configured)
        throw new Error("@nandobfer/integracoes/planos: registre configurePlanosServer({ ... }) ou planosServer({ ... })");
    return configured;
}
const log = () => moduleLogger({ module: "plans" }, configured?.logger);
const toDto = (state) => ({ planos: state.planos, ...state.extras, version: state.version });
export async function getPlansSettings() {
    return toDto(await options().store.read());
}
function defaultPublic(plan) {
    const { ativo: _ativo, padrao: _padrao, ...rest } = plan;
    void _ativo;
    void _padrao;
    return rest;
}
/** Planos ativos, na ordem salva, para a página pública. Nunca lança: banco fora do ar = seção Planos oculta. */
export async function getPublicPlans() {
    try {
        const app = options();
        const { planos } = await app.store.read();
        return planos.filter((plan) => plan.ativo).map((plan) => (app.toPublic ?? defaultPublic)(plan));
    }
    catch (error) {
        log().warn({ err: error instanceof Error ? error.message : error }, "[plans] Planos indisponíveis; a seção Planos fica oculta");
        return [];
    }
}
/** Troca a lista inteira e os extras. Versão otimista: 409 quando outra pessoa salvou antes. Publica só quando gravou. */
export async function updatePlans(input, actorId) {
    const app = options();
    const { planos, version: expected, ...extras } = input;
    const { applied, before } = await app.store.write({ planos, extras, version: expected }, actorId);
    if (!applied)
        throw new DomainError(409, PLANS_CONFLICT_MESSAGE, "VERSION_CONFLICT");
    const defined = Object.fromEntries(Object.entries(extras).filter(([, value]) => value !== undefined));
    const nextExtras = { ...before.extras, ...defined };
    const version = before.version + 1;
    await recordAudit({
        userId: actorId,
        entidade: app.auditEntity ?? "Planos",
        entidadeId: app.auditEntityId ?? "global",
        acao: "ATUALIZAR",
        antes: { planos: before.planos, ...before.extras },
        depois: { planos, ...nextExtras },
    });
    log().info({ by: actorId, planos: planos.length }, "[plans] Planos atualizados");
    try {
        await app.onChanged?.(before.planos, planos, actorId);
    }
    catch (error) {
        log().error({ err: error instanceof Error ? error.message : error }, "[plans] Falha ao aplicar a mudança dos planos");
    }
    try {
        if (hasRuntime())
            await runtime().realtime?.trigger(integrationDebugChannel(PLANOS_INTEGRATION_ID), PLANS_UPDATED_EVENT, { version });
    }
    catch (error) {
        log().warn({ err: error }, "[plans] Falha ao avisar a mudança dos planos em tempo real");
    }
    return { planos, ...nextExtras, version };
}
export const testPlanos = async ({ emit }) => {
    const texts = options().texts ?? {};
    const { planos } = await options().store.read();
    const ativos = planos.filter((plano) => plano.ativo).length;
    emit("success", planos.length ? `${planos.length} plano(s) cadastrado(s), ${ativos} ativo(s) na página inicial` : "Nenhum plano cadastrado: a seção Planos não aparece na página inicial");
    const padrao = planos.find((plano) => plano.padrao);
    if (planos.length)
        emit(padrao ? "success" : "warn", padrao ? (texts.defaultPlan?.(padrao.nome) ?? `Plano padrão: ${padrao.nome}`) : (texts.noDefaultPlan ?? "Nenhum plano padrão"));
    return "Planos carregados";
};
/** Rotas da integração (`/api/integrations/planos/settings`). Ver exige `view`; salvar, `edit`. */
export function planosRoutes() {
    return [
        route("GET", "planos/settings", async () => okResponse(await getPlansSettings())),
        route("PUT", "planos/settings", async ({ request, actor }) => {
            const body = await parseBody(request, options().updateSchema);
            if (!body.ok)
                return body.response;
            return okResponse(await updatePlans(body.data, actor.id));
        }),
    ];
}
export function planosServer(extension) {
    const { store, updateSchema, onChanged, toPublic, auditEntity, auditEntityId, texts, logger, ...rest } = extension;
    configurePlanosServer({ store, updateSchema, onChanged, toPublic, auditEntity, auditEntityId, texts, logger });
    return defineIntegrationServer({ id: PLANOS_INTEGRATION_ID, tester: testPlanos, ...rest, routes: [...planosRoutes(), ...(rest.routes ?? [])] });
}
