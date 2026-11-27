import { randomBytes } from "node:crypto";
/** Integração com chaveiro: algum segredo `keyRing` (várias chaves nomeadas, a principal e o rodízio). */
export function isKeyRingDefinition(definition) {
    return definition.secretFields.some((field) => field.keyRing);
}
/** Id de uma chave nova do chaveiro. */
export const newApiKeyId = () => `key_${randomBytes(9).toString("hex")}`;
