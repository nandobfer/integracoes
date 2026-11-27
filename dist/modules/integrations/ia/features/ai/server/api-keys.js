import { newApiKeyId } from '../../../../../../chunk-43S3VQAM.js';
import { iaServerHooks } from '../../../../../../chunk-HA5Z2VZV.js';
import { aiKeyBillingSchema, billingOf } from '../../../../../../chunk-XAXA7BD6.js';
import { isAiApiKeyProviderId, hasKeyBilling, createAiApiKeySchema, updateAiApiKeySchema, aiApiKeySelectionSchema, AI_PROVIDER_KEYS_UPDATED_EVENT } from '../../../../../../chunk-DXIWOFN4.js';
import { getAiProvider } from '../../../../../../chunk-JUPN2MWD.js';
import { loggerFor, AcaoAuditoria, dbConnect, recordAudit, publishAppEvent, runAfterResponse } from '../../../../../../chunk-2LBP6FIX.js';
import { DomainError } from '../../../../../../chunk-N7TAZHQI.js';
import { Integration } from '../../../../../../chunk-PQIJLOEC.js';
import { createAuditContext } from '../../../../../../chunk-G4XK5KMJ.js';
import { activeApiKeyOf, selectedApiKeysOf } from '../../../../../../chunk-62TZ7HHC.js';
import '../../../../../../chunk-OACSSSDB.js';
import { SecretBoxKeyError } from '../../../../../../chunk-UWQZKCPX.js';
import { requireDefinition } from '../../../../../../chunk-UXG6YCBH.js';
import { invalidateStoredIntegrations } from '../../../../../../chunk-WN4Q32RQ.js';
import { runtime } from '../../../../../../chunk-2TOXMUPB.js';
import '../../../../../../chunk-MIQ6VNEW.js';

// src/integrations/ia/features/ai/server/api-keys.ts
var log = loggerFor({ module: "ai", feature: "api-keys" });
function stripSetAt(billing) {
  const plan = { ...billing };
  delete plan.setAt;
  return plan;
}
var AI_API_KEY_AUDIT_ENTITY = "ChaveApiIA";
function keyRingProvider(provider) {
  if (!isAiApiKeyProviderId(provider)) throw new DomainError(404, "Este provedor n\xE3o usa chaves de API", "AI_PROVIDER_NOT_FOUND");
  return provider;
}
function integrationOf(provider) {
  return getAiProvider(provider).integrationId;
}
async function loadKeyRing(provider) {
  await dbConnect();
  return await Integration.findOne({ integrationId: integrationOf(provider) }).select({ apiKeys: 1, activeApiKeyId: 1, selectedApiKeyIds: 1 }).lean();
}
function primaryIdOf(doc) {
  return activeApiKeyOf(doc)?.id ?? null;
}
function selectedIdsOf(doc) {
  return selectedApiKeysOf(doc).map((item) => item.id);
}
function toDto(item, primaryId, selected) {
  return {
    id: item.id,
    name: item.name,
    active: selected.has(item.id),
    primary: item.id === primaryId,
    billing: stripSetAt(billingOf(item.billing)),
    billingNotices: [],
    createdAt: new Date(item.createdAt).toISOString(),
    updatedAt: new Date(item.updatedAt).toISOString()
  };
}
async function listAiApiKeys(provider) {
  const doc = await loadKeyRing(provider);
  const primaryId = primaryIdOf(doc);
  const selected = new Set(selectedIdsOf(doc));
  const keys = (doc?.apiKeys ?? []).map((item) => toDto(item, primaryId, selected));
  if (hasKeyBilling(provider) && keys.some((key) => key.billing.mode !== "usage")) {
    const { keyBillingNotices } = await import('../../ai-billing/server/key-notices.js');
    const notices = await keyBillingNotices(provider, doc?.apiKeys ?? []).catch((error) => {
      log.warn({ provider, err: error instanceof Error ? error.message : String(error) }, "[ai] avisos dos planos de cobran\xE7a indispon\xEDveis");
      return /* @__PURE__ */ new Map();
    });
    for (const key of keys) key.billingNotices = notices.get(key.id) ?? [];
  }
  return keys.sort((a, b) => Number(b.primary) - Number(a.primary) || Number(b.active) - Number(a.active) || b.createdAt.localeCompare(a.createdAt));
}
function encrypt(secret) {
  try {
    return runtime().secretBox.encrypt(secret);
  } catch (error) {
    if (error instanceof SecretBoxKeyError) throw new DomainError(409, "N\xE3o \xE9 poss\xEDvel salvar a chave: configure INTEGRATIONS_ENCRYPTION_KEY no servidor", "SECRET_BOX_KEY_MISSING");
    throw error;
  }
}
function findKey(doc, keyId) {
  const item = doc?.apiKeys?.find((candidate) => candidate.id === keyId);
  if (!item) throw new DomainError(404, "Chave de API n\xE3o encontrada", "AI_API_KEY_NOT_FOUND");
  return item;
}
function assertUniqueName(doc, name, ignoreId) {
  const taken = doc?.apiKeys?.some((item) => item.id !== ignoreId && item.name.trim().toLowerCase() === name.trim().toLowerCase());
  if (taken) throw new DomainError(409, "J\xE1 existe uma chave com este nome neste provedor", "AI_API_KEY_NAME_TAKEN");
}
async function ensureIntegrationDoc(provider, actorId) {
  const integrationId = integrationOf(provider);
  if (await Integration.exists({ integrationId })) return;
  const def = await requireDefinition(integrationId);
  const doc = new Integration({ integrationId, environment: def.defaultEnvironment, debugMode: false, publicValues: {}, secretValues: {} });
  doc.set("_auditContext", createAuditContext(actorId));
  await doc.save();
}
async function afterKeyRingChange(provider, effects) {
  const integrationId = integrationOf(provider);
  if (effects.primaryChanged) {
    const [{ clearAiCatalogCache }, { resetAiConnectionProbes }] = await Promise.all([import('../../../ai/catalog.js'), import('../../../ai/connection.js')]);
    clearAiCatalogCache();
    resetAiConnectionProbes();
    if (provider === "opencode-go") (await import('../../../ai/opencode-go.js')).clearOpencodeGoCatalogCache();
    if (provider === "command-code") (await import('../../../ai/command-code.js')).clearCommandCodeCatalogCache();
  }
  runAfterResponse("ai-api-key-effects", async () => {
    if (effects.hasPrimary) {
      const { runIntegrationTest } = await import('../../../../../server/test-runner.js');
      await runIntegrationTest(integrationId, { source: "scheduler" }).catch((error) => log.warn({ err: error, integrationId }, "[ai] falha ao testar o provedor com as chaves novas"));
    }
    const onPrimaryKeyChanged = iaServerHooks().onPrimaryKeyChanged;
    if (effects.primaryChanged && onPrimaryKeyChanged) await onPrimaryKeyChanged(provider, integrationId);
  });
}
async function finish(provider, actorId, keyId, acao, antes, depois, effects) {
  invalidateStoredIntegrations();
  await recordAudit({ userId: actorId, entidade: AI_API_KEY_AUDIT_ENTITY, entidadeId: `${provider}:${keyId}`, acao, antes, depois });
  log.info({ provider, keyId, acao, primaryChanged: effects.primaryChanged, poolChanged: effects.poolChanged }, "[ai] chaveiro do provedor alterado");
  if (effects.primaryChanged || effects.poolChanged) await afterKeyRingChange(provider, effects);
  await publishAppEvent(AI_PROVIDER_KEYS_UPDATED_EVENT, { provider });
  return listAiApiKeys(provider);
}
async function updateAiKeyBilling(provider, keyId, raw, actorId) {
  if (!hasKeyBilling(provider)) throw new DomainError(404, "Este provedor n\xE3o tem plano de cobran\xE7a", "AI_PROVIDER_NOT_FOUND");
  const billing = aiKeyBillingSchema.parse(raw);
  const doc = await loadKeyRing(provider);
  const item = findKey(doc, keyId);
  const previous = billingOf(item.billing);
  const before = stripSetAt(previous);
  if (JSON.stringify(before) === JSON.stringify(billing)) return listAiApiKeys(provider);
  const setAt = previous.mode === billing.mode && previous.setAt ? previous.setAt : (/* @__PURE__ */ new Date()).toISOString();
  const stored = { ...billing, setAt };
  await updateKey(provider, keyId, {}, { $set: { "apiKeys.$.billing": stored, "apiKeys.$.updatedAt": /* @__PURE__ */ new Date() }, _auditContext: { userId: actorId } });
  return finish(provider, actorId, keyId, AcaoAuditoria.ATUALIZAR, { provider, name: item.name, plano: before }, { provider, name: item.name, plano: billing }, { primaryChanged: false, poolChanged: false, hasPrimary: primaryIdOf(doc) !== null });
}
async function createAiApiKey(provider, raw, actorId) {
  const input = createAiApiKeySchema.parse(raw);
  const doc = await loadKeyRing(provider);
  assertUniqueName(doc, input.name);
  const secret = encrypt(input.secret);
  await ensureIntegrationDoc(provider, actorId);
  const now = /* @__PURE__ */ new Date();
  const item = { id: newApiKeyId(), name: input.name, secret, createdAt: now, updatedAt: now, createdBy: actorId };
  const primary = !primaryIdOf(doc);
  await Integration.updateOne(
    { integrationId: integrationOf(provider) },
    { $push: { apiKeys: item }, ...primary ? { $set: { activeApiKeyId: item.id, selectedApiKeyIds: [item.id] } } : {}, _auditContext: { userId: actorId } }
  );
  return finish(provider, actorId, item.id, AcaoAuditoria.CRIAR, void 0, { provider, name: item.name, emUso: primary, principal: primary, secret: "(definido)" }, { primaryChanged: primary, poolChanged: primary, hasPrimary: true });
}
async function updateAiApiKey(provider, keyId, raw, actorId) {
  const input = updateAiApiKeySchema.parse(raw);
  const doc = await loadKeyRing(provider);
  const current = findKey(doc, keyId);
  const $set = { "apiKeys.$.updatedAt": /* @__PURE__ */ new Date() };
  const antes = {};
  const depois = {};
  if (input.name !== void 0 && input.name !== current.name) {
    assertUniqueName(doc, input.name, keyId);
    $set["apiKeys.$.name"] = input.name;
    antes.name = current.name;
    depois.name = input.name;
  }
  if (input.secret !== void 0) {
    $set["apiKeys.$.secret"] = encrypt(input.secret);
    antes.secret = "(definido)";
    depois.secret = "(substitu\xEDdo)";
  }
  if (Object.keys(depois).length === 0) return listAiApiKeys(provider);
  await Integration.updateOne({ integrationId: integrationOf(provider), "apiKeys.id": keyId }, { $set, _auditContext: { userId: actorId } });
  const replaced = input.secret !== void 0;
  return finish(provider, actorId, keyId, AcaoAuditoria.ATUALIZAR, { provider, ...antes }, { provider, ...depois }, {
    primaryChanged: replaced && primaryIdOf(doc) === keyId,
    poolChanged: replaced && selectedIdsOf(doc).includes(keyId),
    hasPrimary: primaryIdOf(doc) !== null
  });
}
async function updateKey(provider, keyId, filter, update) {
  const result = await Integration.updateOne({ integrationId: integrationOf(provider), "apiKeys.id": keyId, ...filter }, update);
  if (result.matchedCount > 0) return;
  findKey(await loadKeyRing(provider), keyId);
  throw new DomainError(409, "O chaveiro mudou ao mesmo tempo: confira a lista e tente de novo", "AI_API_KEY_CONFLICT");
}
function addToPool(primaryId, keyId) {
  return { $addToSet: { selectedApiKeyIds: { $each: primaryId && primaryId !== keyId ? [primaryId, keyId] : [keyId] } } };
}
async function setAiApiKeySelected(provider, keyId, raw, actorId) {
  const { selected } = aiApiKeySelectionSchema.parse(raw);
  const doc = await loadKeyRing(provider);
  const item = findKey(doc, keyId);
  const primaryId = primaryIdOf(doc);
  if (selected === selectedIdsOf(doc).includes(keyId)) return listAiApiKeys(provider);
  if (!selected && keyId === primaryId) throw new DomainError(409, "Esta \xE9 a chave principal: torne outra chave principal antes de tir\xE1-la de uso", "AI_API_KEY_PRIMARY");
  const becomesPrimary = selected && !primaryId;
  const audit = { userId: actorId };
  if (becomesPrimary) {
    await updateKey(provider, keyId, { activeApiKeyId: doc?.activeApiKeyId ?? null }, { $set: { activeApiKeyId: keyId, selectedApiKeyIds: [keyId] }, _auditContext: audit });
  } else if (selected) {
    await updateKey(provider, keyId, {}, { ...addToPool(primaryId, keyId), _auditContext: audit });
  } else {
    await updateKey(provider, keyId, { activeApiKeyId: { $ne: keyId } }, { $pull: { selectedApiKeyIds: keyId }, _auditContext: audit });
  }
  return finish(provider, actorId, keyId, AcaoAuditoria.ATUALIZAR, { provider, name: item.name, emUso: !selected }, { provider, name: item.name, emUso: selected, ...becomesPrimary ? { principal: true } : {} }, {
    primaryChanged: becomesPrimary,
    poolChanged: true,
    hasPrimary: true
  });
}
async function makePrimaryAiApiKey(provider, keyId, actorId) {
  const doc = await loadKeyRing(provider);
  const item = findKey(doc, keyId);
  const primaryId = primaryIdOf(doc);
  if (primaryId === keyId) return listAiApiKeys(provider);
  const previous = doc?.apiKeys?.find((candidate) => candidate.id === primaryId);
  await updateKey(provider, keyId, {}, { $set: { activeApiKeyId: keyId }, ...addToPool(primaryId, keyId), _auditContext: { userId: actorId } });
  return finish(provider, actorId, keyId, AcaoAuditoria.ATUALIZAR, { provider, principal: previous?.name ?? null }, { provider, principal: item.name }, { primaryChanged: true, poolChanged: true, hasPrimary: true });
}
async function removeAiApiKey(provider, keyId, actorId) {
  const doc = await loadKeyRing(provider);
  const item = findKey(doc, keyId);
  const isPrimary = primaryIdOf(doc) === keyId;
  const wasSelected = selectedIdsOf(doc).includes(keyId);
  if (isPrimary && (doc?.apiKeys?.length ?? 0) > 1) throw new DomainError(409, "Esta \xE9 a chave principal: torne outra chave principal antes de remov\xEA-la", "AI_API_KEY_PRIMARY");
  await Integration.updateOne(
    { integrationId: integrationOf(provider) },
    { $pull: { apiKeys: { id: keyId }, selectedApiKeyIds: keyId }, ...isPrimary ? { $set: { activeApiKeyId: null } } : {}, _auditContext: { userId: actorId } }
  );
  return finish(provider, actorId, keyId, AcaoAuditoria.EXCLUIR, { provider, name: item.name, emUso: wasSelected, principal: isPrimary }, void 0, {
    primaryChanged: isPrimary,
    poolChanged: wasSelected && !isPrimary,
    hasPrimary: !isPrimary
  });
}

export { AI_API_KEY_AUDIT_ENTITY, createAiApiKey, keyRingProvider, listAiApiKeys, makePrimaryAiApiKey, removeAiApiKey, setAiApiKeySelected, updateAiApiKey, updateAiKeyBilling };
