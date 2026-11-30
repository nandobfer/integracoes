import { AcaoAuditoria, DomainError, dbConnect, publishAppEvent, recordAudit } from "../../../server/services.js";
import { fail, warnResult } from "../../../server/tester.js";
import { listAiAgents, listAiModels } from "../ai/catalog.js";
import { confirmAiProviderConnection } from "../ai/connection.js";
import { AiProviderError } from "../ai/errors.js";
import { getAiProvider } from "../ai/providers.js";
import { aiProviderSettingsLabel } from "../constants.js";
import { iaModels } from "../models/index.js";
import { AI_AGENTS_SETTINGS_LABEL, AI_FEATURE_AUDIT_ENTITY, AI_FEATURE_UPDATED_EVENT } from "./index.js";
/**
 * Core de agentes — SOMENTE servidor (OPE-230): configuração salva de cada agente/feature (`ai_feature_settings`),
 * disponibilidade (provedor configurado e conectado na hora), conferência do catálogo ao salvar e o teste do hub
 * "Agentes". O schema e os valores iniciais de cada agente vêm do app.
 */
export * from "./index.js";
/** Configuração salva (validada pelo schema do app); inválida ou ausente cai nos valores iniciais. */
export async function loadAgentSettings(feature, schema, defaults) {
    await dbConnect();
    const doc = (await iaModels().AiFeatureSetting.findOne({ feature }).lean());
    if (!doc)
        return { settings: defaults, isDefault: true, updatedAt: null };
    const parsed = schema.safeParse({ ...defaults, ...doc.settings });
    return { settings: parsed.success ? parsed.data : defaults, isDefault: !parsed.success, updatedAt: doc.updatedAt ?? null };
}
/** Grava a configuração (upsert no mesmo documento), audita (`FeatureIA`) e avisa o app (`ai-feature-updated`). */
export async function persistAgentSettings(feature, next, actorId, before) {
    await dbConnect();
    await iaModels().AiFeatureSetting.updateOne({ feature }, { $set: { settings: next, updatedAt: new Date(), updatedBy: actorId } }, { upsert: true });
    await recordAudit({
        userId: actorId,
        entidade: AI_FEATURE_AUDIT_ENTITY,
        entidadeId: feature,
        acao: before.isDefault ? AcaoAuditoria.CRIAR : AcaoAuditoria.ATUALIZAR,
        antes: before.isDefault ? undefined : before.settings,
        depois: next,
    });
    await publishAppEvent(AI_FEATURE_UPDATED_EVENT, { feature }).catch(() => undefined);
}
/** Pode ser usada agora? Sem `available`, `reason` explica (botão desabilitado com o motivo). */
export async function agentAvailability(settings, featureLabel) {
    if (!settings.enabled)
        return { available: false, reason: `${featureLabel} está desativada em ${AI_AGENTS_SETTINGS_LABEL}` };
    if (!settings.provider || !settings.model)
        return { available: false, reason: `Selecione o provedor e o modelo em ${AI_AGENTS_SETTINGS_LABEL}` };
    // Confirma na hora: o status gravado pode ser de uma verificação periódica que falhou de passagem.
    const status = await confirmAiProviderConnection(settings.provider);
    const name = getAiProvider(settings.provider).name;
    if (!status.configured)
        return { available: false, reason: `${name} não está configurado` };
    if (!status.connected)
        return { available: false, reason: `${name} não está conectado${status.detail ? ` (${status.detail})` : ""}: o provedor não respondeu agora; o resultado fica em ${aiProviderSettingsLabel(name)}` };
    return { available: true, reason: null };
}
/**
 * Confere no provedor o modelo, a variante e o agente escolhidos e, no OpenCode, as reservas. Provedor desconectado só
 * recusa quando a feature está ligada.
 */
export async function assertAgentCatalog(settings, fallbacks = []) {
    if (!settings.provider || !settings.model)
        return;
    const provider = getAiProvider(settings.provider);
    const status = await confirmAiProviderConnection(settings.provider);
    if (!status.connected) {
        if (settings.enabled)
            throw new DomainError(409, `${provider.name} não está conectado${status.detail ? ` (${status.detail})` : ""}: teste a conexão antes de ativar a feature`, "AI_PROVIDER_DISCONNECTED");
        return;
    }
    try {
        const models = await listAiModels(settings.provider);
        const model = models.find((item) => item.id === settings.model);
        if (!model)
            throw new DomainError(400, `Modelo ${settings.model} não está disponível no ${provider.name}`, "AI_MODEL_NOT_FOUND");
        if (settings.variant && !model.variants.includes(settings.variant))
            throw new DomainError(400, `${provider.variantLabel} "${settings.variant}" não existe no modelo ${model.name}`, "AI_VARIANT_NOT_FOUND");
        if (settings.provider === "opencode") {
            for (const [index, choice] of fallbacks.entries()) {
                const found = models.find((item) => item.id === choice.model);
                if (!found)
                    throw new DomainError(400, `Fallback ${index + 1}: modelo ${choice.model} não está disponível no ${provider.name}`, "AI_MODEL_NOT_FOUND");
                if (choice.variant && !found.variants.includes(choice.variant))
                    throw new DomainError(400, `Fallback ${index + 1}: ${provider.variantLabel} "${choice.variant}" não existe no modelo ${found.name}`, "AI_VARIANT_NOT_FOUND");
            }
        }
        if (provider.supportsAgent && settings.agent) {
            const agents = await listAiAgents();
            if (!agents.some((agent) => agent.id === settings.agent))
                throw new DomainError(400, `Agente ${settings.agent} não existe no OpenCode`, "AI_AGENT_NOT_FOUND");
        }
    }
    catch (error) {
        if (error instanceof AiProviderError)
            throw new DomainError(502, error.message, "AI_PROVIDER_ERROR");
        throw error;
    }
}
/** Campos que não se aplicam ao provedor escolhido são gravados vazios. */
export function normalizeProviderFields(input) {
    const provider = input.provider ? getAiProvider(input.provider) : null;
    return {
        ...input,
        agent: provider?.supportsAgent ? input.agent || null : null,
        variant: input.variant || null,
        temperature: provider?.supportsSampling ? input.temperature : null,
        maxOutputTokens: provider?.supportsSampling ? input.maxOutputTokens : null,
    };
}
/**
 * Teste do hub "Agentes" (molde do Zaturno): confere a disponibilidade de cada agente ligado. Verde com todos
 * disponíveis, amarelo com parte, erro com nenhum. Sem agente ligado, avisa em amarelo.
 */
export function aiAgentsTester(checks) {
    return async ({ emit }) => {
        const list = await checks();
        const enabled = list.filter((item) => item.enabled);
        for (const item of list) {
            if (!item.enabled)
                emit("info", `${item.label}: desativado`);
            else
                emit(item.availability.available ? "success" : "error", item.availability.available ? `${item.label}: disponível` : `${item.label}: ${item.availability.reason ?? "indisponível"}`);
        }
        if (enabled.length === 0)
            return warnResult("Nenhum agente ligado");
        const available = enabled.filter((item) => item.availability.available).length;
        if (available === 0)
            fail("Nenhum agente ligado está disponível: confira os provedores em Provedores de IA");
        if (available < enabled.length)
            return warnResult(`${available} de ${enabled.length} agente(s) disponível(is)`);
        return `${available} agente(s) disponível(is)`;
    };
}
