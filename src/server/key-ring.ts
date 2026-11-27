import { randomBytes } from "node:crypto"
import type { IntegrationDefinition } from "../core/definition"

/** Integração com chaveiro: algum segredo `keyRing` (várias chaves nomeadas, a principal e o rodízio). */
export function isKeyRingDefinition(definition: Pick<IntegrationDefinition, "secretFields">): boolean {
    return definition.secretFields.some((field) => field.keyRing)
}

/** Id de uma chave nova do chaveiro. */
export const newApiKeyId = () => `key_${randomBytes(9).toString("hex")}`
