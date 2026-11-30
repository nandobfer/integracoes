import { isEncryptedSecret } from "../../../server/secret-box.js";
import { runtime } from "../../../server/runtime.js";
import { activeApiKeyOf, selectedApiKeysOf } from "../../../server/config.js";
import { loadStoredIntegration } from "../../../server/store.js";
import { loggerFor } from "../../../server/services.js";
import { aiProviderSettingsLabel } from "../constants.js";
import { AiProviderError } from "./errors.js";
import { isKeyFailureStatus, keyFailuresMessage, rotateFrom } from "./key-rotation.js";
/** Logger sob demanda: módulos que mockam o logger sem `loggerFor` também importam este arquivo. */
const log = () => loggerFor({ module: "ai", feature: "api-keys" });
function decrypt(item) {
    if (!item || !isEncryptedSecret(item.secret))
        return null;
    let apiKey;
    try {
        apiKey = runtime().secretBox.decrypt(item.secret);
    }
    catch {
        return null;
    }
    return apiKey.trim() ? { id: item.id, name: item.name, apiKey } : null;
}
/** Chave principal (Engramind, teste do provedor e "Todas" da assinatura do Go); `null` sem principal. */
export async function getPrimaryAiProviderKey(integrationId) {
    return decrypt(activeApiKeyOf(await loadStoredIntegration(integrationId)));
}
/** Uma chave do chaveiro pelo id (em uso ou não), decifrada só no servidor; `null` se não existe ou não decifra. */
export async function getAiProviderKeyById(integrationId, keyId) {
    const stored = await loadStoredIntegration(integrationId);
    return decrypt(stored?.apiKeys?.find((key) => key.id === keyId));
}
/** Todas as chaves cadastradas (em uso ou não), decifradas; a que não decifra fica de fora (ex.: saldo somado do Vercel AI Gateway). */
export async function allAiProviderKeys(integrationId) {
    const stored = await loadStoredIntegration(integrationId);
    return (stored?.apiKeys ?? []).map(decrypt).filter((key) => key !== null);
}
/** Chaves em uso (rodízio), decifradas; a que não decifra fica de fora (com log, sem o segredo). */
export async function getAiProviderKeyPool(integrationId) {
    const pool = [];
    for (const item of selectedApiKeysOf(await loadStoredIntegration(integrationId))) {
        const key = decrypt(item);
        if (key)
            pool.push(key);
        else
            log().warn({ integrationId, keyId: item.id }, "[ai] chave em uso não decifra; fora do rodízio");
    }
    return pool;
}
/** Cursor do rodízio por provedor (por processo). */
const cursors = new Map();
/** Ordem desta geração/chamada: começa na próxima chave do rodízio e avança o cursor. */
export function nextKeyOrder(integrationId, pool) {
    const cursor = cursors.get(integrationId) ?? 0;
    cursors.set(integrationId, cursor + 1);
    return rotateFrom(pool, cursor);
}
/** Só para testes: zera o rodízio. */
export function resetAiKeyRotation() {
    cursors.clear();
}
/** Ordem das chaves em uso desta geração/chamada, ou erro acionável em pt-BR (sem chave = não configurado). */
export async function requireAiProviderKeyOrder(integrationId, providerName) {
    const pool = await getAiProviderKeyPool(integrationId);
    if (pool.length === 0)
        throw new AiProviderError(`${providerName} sem chave de API ativa: cadastre e ative uma chave em ${aiProviderSettingsLabel(providerName)}`);
    return nextKeyOrder(integrationId, pool);
}
/** Todas as chaves tentadas falharam; `lastKeyId` é a última tentada (atribuição do registro de uso). */
export class AiKeysExhaustedError extends AiProviderError {
    failures;
    lastKeyId;
    constructor(message, failures, lastKeyId) {
        super(message);
        this.failures = failures;
        this.lastKeyId = lastKeyId;
        this.name = "AiKeysExhaustedError";
    }
}
/**
 * Tenta as chaves na ordem. Com uma chave só, a resposta volta sem alteração (comportamento de antes
 * do rodízio). Com várias, falha de chave cancela o corpo e passa para a próxima; todas falhando lança
 * `AiKeysExhaustedError` com a lista. Erro que não é da chave (5xx, rede, abort) não troca de chave.
 */
async function attemptKeys(order, label, call) {
    const failures = [];
    for (const key of order) {
        const response = await call(key);
        if (order.length === 1 || !isKeyFailureStatus(response.status))
            return { response, key };
        failures.push({ name: key.name, status: response.status });
        log().warn({ label, keyId: key.id, status: response.status }, "[ai] chave falhou; tentando a próxima do rodízio");
        await response.body?.cancel().catch(() => undefined);
    }
    throw new AiKeysExhaustedError(keyFailuresMessage(label, failures), failures, order[order.length - 1].id);
}
/**
 * Chamada direta (listar modelos, JEV, catálogo do Go) com troca de chave em falha. `keys` fixa as
 * chaves (ex.: conferir uma chave só no teste); sem ele, usa a próxima ordem do rodízio.
 */
export async function fetchWithKeyFailover(integrationId, label, call, options = {}) {
    const order = options.keys?.length ? options.keys : await requireAiProviderKeyOrder(integrationId, label);
    return attemptKeys(order, label, call);
}
/** Corpo que pode ser reenviado a outra chave (as SDKs mandam JSON em string). */
function isReplayable(body) {
    return body == null || typeof body === "string" || body instanceof ArrayBuffer || ArrayBuffer.isView(body) || body instanceof URLSearchParams;
}
function swapSecret(headers, from, to) {
    if (from === to)
        return;
    const touched = [];
    headers.forEach((value, name) => {
        if (value.includes(from))
            touched.push([name, value.split(from).join(to)]);
    });
    for (const [name, value] of touched)
        headers.set(name, value);
}
/**
 * `fetch` das SDKs com rodízio e troca de chave: a SDK põe o segredo inicial no cabeçalho dela
 * (`Authorization: Bearer`, `x-api-key`, `x-goog-api-key`) e cada tentativa troca esse segredo, em
 * todos os cabeçalhos, pelo da chave da vez (`applyKey` acrescenta cabeçalhos próprios, como o Go). A
 * chave que respondeu fica fixa para os próximos passos do turno.
 */
export function createKeyFailoverFetch(options) {
    const { order, label } = options;
    if (order.length === 0)
        throw new AiProviderError(`${label} sem chave de API ativa`);
    const initial = order[0];
    let current = initial;
    const fetchImpl = async (input, init) => {
        const replayable = !(input instanceof Request) && isReplayable(init?.body);
        const attempts = replayable ? [current, ...order.filter((key) => key.id !== current.id)] : [current];
        const { response, key } = await attemptKeys(attempts, label, (key) => {
            const headers = new Headers(init?.headers);
            swapSecret(headers, initial.apiKey, key.apiKey);
            options.applyKey?.(headers, key);
            return (options.baseFetch ?? globalThis.fetch)(input, { ...init, headers });
        });
        current = key;
        return response;
    };
    return { fetch: fetchImpl, initialApiKey: initial.apiKey, current: () => current };
}
