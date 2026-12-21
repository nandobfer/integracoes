/**
 * Provedores de IA (módulo PURO, usado pela tela e pelo servidor). Cada provedor é uma
 * integração-filha de "Provedores de IA" (`ai_providers`) no catálogo de integrações.
 */
export const AI_PROVIDER_IDS = ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev", "vercel-gateway"];
/** Provedores fixos que geram texto (ex.: "Resumos de tarefas" e "Tags de tarefas"); os customizados também geram. */
export const AI_TEXT_PROVIDER_IDS = ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "vercel-gateway"];
export const AI_CUSTOM_PROVIDER_PREFIX = "custom-";
export const AI_CUSTOM_INTEGRATION_PREFIX = "ai_custom_";
export const AI_CUSTOM_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
export function isCustomAiProviderId(value) {
    return value.startsWith(AI_CUSTOM_PROVIDER_PREFIX) && AI_CUSTOM_SLUG_PATTERN.test(value.slice(AI_CUSTOM_PROVIDER_PREFIX.length));
}
export const customAiProviderId = (slug) => `${AI_CUSTOM_PROVIDER_PREFIX}${slug}`;
export const customAiIntegrationId = (slug) => `${AI_CUSTOM_INTEGRATION_PREFIX}${slug}`;
export const customSlugOf = (id) => id.slice(AI_CUSTOM_PROVIDER_PREFIX.length);
export function customSlugOfIntegration(integrationId) {
    if (!integrationId.startsWith(AI_CUSTOM_INTEGRATION_PREFIX))
        return null;
    const slug = integrationId.slice(AI_CUSTOM_INTEGRATION_PREFIX.length);
    return AI_CUSTOM_SLUG_PATTERN.test(slug) ? slug : null;
}
export const AI_PROVIDERS = [
    { id: "opencode", integrationId: "ai_opencode", name: "OpenCode", supportsTextGeneration: true, supportsSampling: false, supportsAgent: true, variantLabel: "Variante" },
    { id: "gemini", integrationId: "ai_gemini", name: "Gemini", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Raciocínio (thinking)" },
    { id: "anthropic", integrationId: "ai_anthropic", name: "Anthropic", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Raciocínio" },
    { id: "openai", integrationId: "ai_openai", name: "OpenAI", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
    { id: "deepseek", integrationId: "ai_deepseek", name: "DeepSeek", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Raciocínio" },
    // Só inferência pela API do Go (assinatura OpenCode Go): não abre sessão no host nem roda agente.
    { id: "opencode-go", integrationId: "ai_opencode_go", name: "OpenCode Go", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
    // Provider API do Command Code (OPE-190): só inferência por API, sem sessão no host nem agente.
    { id: "command-code", integrationId: "ai_command_code", name: "Command Code", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
    { id: "jev", integrationId: "ai_jev", name: "JEV", supportsTextGeneration: false, supportsSampling: false, supportsAgent: false, variantLabel: "Variante" },
    // Vercel AI Gateway (OPE-230, formato do Zaturno): modelos `provedor/modelo` de vários provedores, com o custo informado na resposta.
    { id: "vercel-gateway", integrationId: "ai_vercel_gateway", name: "Vercel AI Gateway", supportsTextGeneration: true, supportsSampling: true, supportsAgent: false, variantLabel: "Esforço de raciocínio" },
];
/**
 * Provedores customizados conhecidos neste processo/navegador (nome exibido). O servidor preenche ao
 * carregar `ai_custom_providers`; o navegador, ao ler a lista. Sem registro, o nome é o slug.
 */
const knownCustomNames = new Map();
export function setKnownCustomAiProviders(list) {
    knownCustomNames.clear();
    for (const item of list)
        knownCustomNames.set(item.slug, item.name);
}
export function knownCustomAiProviders() {
    return [...knownCustomNames.keys()].map((slug) => customProviderDef(customAiProviderId(slug)));
}
function customProviderDef(id) {
    const slug = customSlugOf(id);
    return {
        id,
        integrationId: customAiIntegrationId(slug),
        name: knownCustomNames.get(slug) ?? slug,
        supportsTextGeneration: true,
        supportsSampling: true,
        supportsAgent: false,
        variantLabel: "Esforço de raciocínio",
    };
}
export function getAiProvider(id) {
    if (isCustomAiProviderId(id))
        return customProviderDef(id);
    return AI_PROVIDERS.find((provider) => provider.id === id);
}
/** Provedores fixos e os customizados conhecidos, nesta ordem. */
export function listAiProviders() {
    return [...AI_PROVIDERS, ...knownCustomAiProviders()];
}
export function isAiProviderId(value) {
    return AI_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
/** Provedor de texto? As features de texto só aceitam estes (o JEV fica de fora). */
export function isAiTextProviderId(value) {
    return AI_TEXT_PROVIDER_IDS.includes(value) || isCustomAiProviderId(value);
}
export function aiProviderOfIntegration(integrationId) {
    const slug = customSlugOfIntegration(integrationId);
    if (slug)
        return customProviderDef(customAiProviderId(slug));
    return AI_PROVIDERS.find((provider) => provider.integrationId === integrationId);
}
/** Tipos de pergunta de decisão, no formato do JEV (`noul` = sim/não com probabilidade). */
export const AI_DECISION_QUESTION_TYPES = ["noul", "score", "choice"];
/** Provedores fixos com modelos de decisão. */
export const AI_DECISION_PROVIDER_IDS = ["gemini", "openai", "vercel-gateway", "jev"];
export function isAiDecisionProviderId(value) {
    return AI_DECISION_PROVIDER_IDS.includes(value);
}
export const GEMINI_THINKING_LEVELS = ["low", "medium", "high"];
/** Níveis de raciocínio (opção `reasoning` da AI SDK) dos modelos que raciocinam na Anthropic, OpenAI e DeepSeek. */
export const AI_REASONING_LEVELS = ["low", "medium", "high"];
export function isAiReasoningLevel(value) {
    return AI_REASONING_LEVELS.includes(value);
}
