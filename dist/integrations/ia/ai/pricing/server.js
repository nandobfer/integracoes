import { loggerFor } from "../../../../server/services.js";
import { commandCodePrice } from "./command-code.js";
import { listCostOf, missingCost, reportedListCost } from "./compute.js";
import { DEEPSEEK_DEFAULT_HOLIDAYS_TEXT, deepseekPrice, parseHolidayList } from "./deepseek.js";
import { isModelsDevProvider, modelsDevPrice } from "./models-dev.js";
import { loadModelsDevCatalog, persistCatalogCopy, resetPriceCatalogsForTests, storedCatalogCopy } from "../../../models-dev/server.js";
import { configureModelsDev } from "../../../models-dev/server.js";
import { iaModels } from "../../models/index.js";
// As cópias dos catálogos usam o modelo trocável do `/ia` (`configureIaServer({ models })`).
configureModelsDev({ model: () => iaModels().AiPriceCatalog });
/**
 * Custo de tabela no servidor (OPE-203). `createStepPricer` carrega a tabela do provedor UMA vez por turno — com
 * prazo próprio e o sinal de quem pediu — e calcula cada passo de forma síncrona. Fonte que falha ou estoura o prazo:
 * vale a última cópia boa (memória, depois o banco), com aviso no log; sem cópia, os passos ficam sem preço com o
 * motivo. Cancelamento de quem pediu propaga (nunca vira "sem preço").
 */
const log = () => loggerFor({ module: "ai", feature: "pricing" });
export { PRICE_CATALOG_TIMEOUT_MS, loadModelsDevCatalog } from "../../../models-dev/server.js";
const errorText = (error) => (error instanceof Error ? error.message : String(error));
/** Somente testes: zera as cópias em memória. */
export function resetPricingCacheForTests() {
    resetPriceCatalogsForTests();
}
/** Preços do Command Code pelo catálogo da geração (prazo e cópia em memória dele); sem ele, a cópia do banco. */
export async function loadCommandCodePricing(signal) {
    const { commandCodePricingCatalog } = await import("../command-code.js");
    const live = await commandCodePricingCatalog(signal);
    if (live && Object.keys(live.pricing).length) {
        void persistCatalogCopy("command-code", live.pricing);
        return { data: live.pricing, at: live.at };
    }
    const stored = await storedCatalogCopy("command-code");
    if (stored)
        log().warn({ at: stored.at }, "[ai] catálogo do Command Code sem preços; usando a cópia gravada no banco");
    else
        log().warn("[ai] catálogo do Command Code indisponível e sem cópia anterior: passos sem preço");
    return stored;
}
async function deepseekHolidays() {
    try {
        const { getIntegrationConfig } = await import("../../../../server/config.js");
        return parseHolidayList((await getIntegrationConfig("ai_deepseek")).offPeakHolidays ?? DEEPSEEK_DEFAULT_HOLIDAYS_TEXT);
    }
    catch (error) {
        log().warn({ err: errorText(error) }, "[ai] feriados do DeepSeek indisponíveis: nenhum feriado considerado");
        return new Set();
    }
}
/** Preço fixo carregado (ou o motivo de não haver preço). */
function fromPrice(price, reason, source) {
    return { price: (tokens) => (price ? listCostOf(tokens, price) : missingCost(reason, source)) };
}
/**
 * Prepara o preço do modelo para um turno. Lança só quando `signal` foi cancelado; qualquer outra falha vira um
 * pricer sem preço (com o motivo) para não segurar o turno.
 */
export async function createStepPricer(input) {
    const { provider, model, signal } = input;
    if (provider === "opencode-go")
        return { price: (_tokens, _at, billing) => reportedListCost(billing?.listCostUsd, "opencode-go-response") };
    // O Gateway informa o custo cobrado de cada passo (OPE-230); ele é o custo de tabela.
    if (provider === "vercel-gateway")
        return { price: (_tokens, _at, billing) => reportedListCost(billing?.listCostUsd, "vercel-gateway-response") };
    if (provider === "deepseek") {
        const holidays = await deepseekHolidays();
        return {
            price: (tokens, at) => {
                const price = deepseekPrice(model, at, holidays);
                return price ? listCostOf(tokens, price) : missingCost(`O modelo ${model} não está na tabela oficial do DeepSeek`, "deepseek-table");
            },
        };
    }
    if (provider === "command-code") {
        const catalog = await loadCommandCodePricing(signal);
        if (!catalog)
            return fromPrice(null, "Catálogo de preços do Command Code indisponível", "command-code-catalog");
        return fromPrice(commandCodePrice(catalog.data[model], catalog.at), `O modelo ${model} não tem preço no catálogo do Command Code`, "command-code-catalog");
    }
    if (isModelsDevProvider(provider)) {
        const catalog = await loadModelsDevCatalog(signal);
        if (!catalog)
            return fromPrice(null, "Catálogo de preços do models.dev indisponível", "models.dev");
        return fromPrice(modelsDevPrice(catalog.data, provider, model, catalog.at), `O modelo ${model} não tem preço no models.dev`, "models.dev");
    }
    return fromPrice(null, `O provedor ${provider} não tem tabela de preço`, null);
}
