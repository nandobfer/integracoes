import { runtime } from './chunk-W2OY6UOL.js';
import { createHash, createDecipheriv, randomBytes, createCipheriv } from 'crypto';

// src/server/registry-runtime.ts
var DYNAMIC_TTL_MS = 1e4;
var dynamicCache = null;
var dynamicInflight = null;
function invalidateDynamicIntegrations() {
  dynamicCache = null;
}
async function loadDynamic() {
  const deps = runtime();
  const extra = [];
  for (const adapter of deps.adapters) {
    if (!adapter.dynamicChildren) continue;
    try {
      extra.push(...await adapter.dynamicChildren());
    } catch (error) {
      deps.logger.warn({ err: error instanceof Error ? error.message : error, adapter: adapter.id ?? adapter.kind }, "[integrations] Falha ao carregar integra\xE7\xF5es din\xE2micas");
    }
  }
  return deps.registry.withDynamic(extra);
}
async function activeRegistry() {
  const deps = runtime();
  if (!deps.adapters.some((adapter) => adapter.dynamicChildren)) return deps.registry;
  if (process.env.NEXT_PHASE === "phase-production-build") return deps.registry;
  if (dynamicCache && Date.now() - dynamicCache.at < DYNAMIC_TTL_MS) return dynamicCache.registry;
  if (!dynamicInflight) {
    dynamicInflight = loadDynamic().then((registry) => {
      dynamicCache = { at: Date.now(), registry };
      return registry;
    }).finally(() => {
      dynamicInflight = null;
    });
  }
  return dynamicInflight;
}
async function getDefinition(id) {
  return runtime().registry.get(id) ?? (await activeRegistry()).get(id);
}
async function requireDefinition(id) {
  const def = await getDefinition(id);
  if (!def) throw new Error(`Integra\xE7\xE3o desconhecida: ${id}`);
  return def;
}
function serverAdapterFor(def) {
  const adapters = runtime().adapters;
  return adapters.find((adapter) => adapter.id === def.id) ?? (def.kind ? adapters.find((adapter) => adapter.kind === def.kind && !adapter.id) : void 0);
}
var SECRET_BOX_VERSION = 1;
var DEFAULT_SECRET_BOX_ENV = "INTEGRATIONS_ENCRYPTION_KEY";
var SecretBoxKeyError = class extends Error {
  constructor(message = `Chave de criptografia das integra\xE7\xF5es ausente (${DEFAULT_SECRET_BOX_ENV})`) {
    super(message);
    this.name = "SecretBoxKeyError";
  }
};
var SecretBoxDecryptError = class extends Error {
  constructor() {
    super("N\xE3o foi poss\xEDvel descriptografar o segredo: valor corrompido ou chave diferente da usada na grava\xE7\xE3o");
    this.name = "SecretBoxDecryptError";
  }
};
function resolveSecretBoxKey(raw) {
  const value = raw?.trim();
  if (!value) return null;
  const decoded = Buffer.from(value, "base64");
  if (decoded.length === 32) return decoded;
  if (/^[0-9a-f]{64}$/i.test(value)) return Buffer.from(value, "hex");
  return createHash("sha256").update(value, "utf8").digest();
}
function isEncryptedSecret(value) {
  if (!value || typeof value !== "object") return false;
  const v = value;
  return v.v === SECRET_BOX_VERSION && typeof v.iv === "string" && typeof v.tag === "string" && typeof v.ct === "string";
}
function createSecretBox(options = {}) {
  const readKey = () => resolveSecretBoxKey(options.key ? options.key() : process.env[DEFAULT_SECRET_BOX_ENV]);
  return {
    isConfigured: () => readKey() !== null,
    fingerprint() {
      const key = readKey();
      return key ? createHash("sha256").update(key).digest("hex").slice(0, 8) : null;
    },
    deriveSubkey(purpose) {
      const key = readKey();
      return key ? createHash("sha256").update(key).update(`:${purpose}`, "utf8").digest() : null;
    },
    encrypt(plain) {
      const key = readKey();
      if (!key) throw new SecretBoxKeyError();
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
      return { v: SECRET_BOX_VERSION, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), ct: ct.toString("base64") };
    },
    decrypt(box) {
      const key = readKey();
      if (!key) throw new SecretBoxKeyError();
      try {
        const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(box.iv, "base64"));
        decipher.setAuthTag(Buffer.from(box.tag, "base64"));
        return Buffer.concat([decipher.update(Buffer.from(box.ct, "base64")), decipher.final()]).toString("utf8");
      } catch {
        throw new SecretBoxDecryptError();
      }
    }
  };
}

export { DEFAULT_SECRET_BOX_ENV, SECRET_BOX_VERSION, SecretBoxDecryptError, SecretBoxKeyError, activeRegistry, createSecretBox, getDefinition, invalidateDynamicIntegrations, isEncryptedSecret, requireDefinition, resolveSecretBoxKey, serverAdapterFor };
