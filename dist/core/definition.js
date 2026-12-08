/** `baseUrlField` especial: URL interna da aplicação. */
export const EXPLORER_INTERNAL_BASE_URL = "internal";
/** Parâmetro da URL com a aba ativa da página de uma integração (o mesmo `TAB_PARAM` da interface). */
export const HOST_TAB_PARAM = "aba";
/** A integração é exibida como aba da página da mãe (sem página própria). */
export function isHostedIntegration(definition) {
    return Boolean(definition.parent && definition.hostTab);
}
export function defineIntegration(definition) {
    return definition;
}
/** Definição publicada pela biblioteca (uso interno): marca a origem `library`. */
export function defineLibraryIntegration(definition) {
    return { ...definition, source: "library" };
}
/** Origem efetiva da definição (`app` quando não declarada). */
export function integrationSource(definition) {
    return definition.source ?? "app";
}
/** Acrescenta ou troca partes de uma definição existente (ex.: campos extras de um app), sem copiá-la. */
export function extendDefinition(definition, extension) {
    return {
        ...definition,
        ...extension,
        publicFields: extension.publicFields ?? definition.publicFields,
        secretFields: extension.secretFields ?? definition.secretFields,
        cronJobs: [...(definition.cronJobs ?? []), ...(extension.cronJobs ?? [])],
    };
}
/** Ativável: tem o campo público `active`. Desativada, fica fora do teste periódico e das suas rotinas. */
export function isActivatable(definition) {
    return definition.publicFields.some((field) => field.key === "active");
}
/** URL da documentação padrão (`defaultSwagger`) a partir dos valores públicos; `undefined` sem a URL base. */
export function defaultSwaggerUrl(definition, values) {
    if (!definition.defaultSwagger)
        return undefined;
    const base = values[definition.defaultSwagger.baseUrlField];
    if (typeof base !== "string" || !base.trim())
        return undefined;
    return `${base.trim().replace(/\/+$/, "")}${definition.defaultSwagger.path}`;
}
/** Descrição do campo "Documentação Swagger (OpenAPI)", comum a todas as integrações. */
export const SWAGGER_URL_DESCRIPTION = "URL de uma documentação OpenAPI 3.x (JSON): a especificação (ex.: /openapi.json) ou a página do Swagger UI que a publica (ex.: /docs). Outros formatos não são aceitos.";
export function integrationDebugChannel(id) {
    return `private-integration-${id}`;
}
export const INTEGRATION_DEBUG_CHANNEL_PREFIX = "private-integration-";
export const INTEGRATION_DEBUG_EVENT = "debug-log";
/**
 * Início/fim de um teste de conexão (manual ou automático), no mesmo canal privado do debug.
 * Payload: `IntegrationStatusEvent`.
 */
export const INTEGRATION_STATUS_EVENT = "status-updated";
