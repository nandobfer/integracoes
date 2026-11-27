/**
 * Criptografia simétrica dos campos privados das integrações.
 *
 * AES-256-GCM com IV aleatório de 12 bytes e tag de autenticação de 16 bytes. A chave aceita
 * qualquer texto não vazio: base64 de 32 bytes ou hex de 64 caracteres são usados diretamente
 * (compatibilidade); qualquer outro valor é derivado para 32 bytes com SHA-256. Recomendado:
 * `openssl rand -base64 32`. O valor persistido carrega `v` para permitir rotação futura de
 * algoritmo/chave sem migrar tudo de uma vez.
 *
 * Padrão: a chave vem de `INTEGRATIONS_ENCRYPTION_KEY` (o mesmo nome do Opex, do Zaturno e do
 * dndicas). `createSecretBox({ key })` aceita outra origem.
 *
 * Fail-closed: sem chave, `encrypt` e `decrypt` lançam `SecretBoxKeyError` — nunca gravamos segredo
 * em texto puro nem "adivinhamos" uma chave.
 */
declare const SECRET_BOX_VERSION: 1;
declare const DEFAULT_SECRET_BOX_ENV = "INTEGRATIONS_ENCRYPTION_KEY";
interface EncryptedSecret {
    v: typeof SECRET_BOX_VERSION;
    iv: string;
    tag: string;
    ct: string;
}
declare class SecretBoxKeyError extends Error {
    constructor(message?: string);
}
declare class SecretBoxDecryptError extends Error {
    constructor();
}
interface SecretBox {
    isConfigured(): boolean;
    /** Impressão digital curta da chave, para diagnosticar divergência entre instâncias sem expô-la. */
    fingerprint(): string | null;
    /** Subchave derivada para outro uso (ex.: assinar tokens HMAC), sem expor a chave original. */
    deriveSubkey(purpose: string): Buffer | null;
    encrypt(plain: string): EncryptedSecret;
    decrypt(box: EncryptedSecret): string;
}
declare function resolveSecretBoxKey(raw: string | undefined): Buffer | null;
declare function isEncryptedSecret(value: unknown): value is EncryptedSecret;
/** `key`: lida a cada uso (padrão: `process.env.INTEGRATIONS_ENCRYPTION_KEY`), para refletir troca de ambiente. */
declare function createSecretBox(options?: {
    key?: () => string | undefined;
}): SecretBox;

export { DEFAULT_SECRET_BOX_ENV as D, type EncryptedSecret as E, type SecretBox as S, SECRET_BOX_VERSION as a, SecretBoxDecryptError as b, SecretBoxKeyError as c, createSecretBox as d, isEncryptedSecret as i, resolveSecretBoxKey as r };
