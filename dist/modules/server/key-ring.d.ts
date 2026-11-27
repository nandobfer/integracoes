import type { IntegrationDefinition } from "../core/definition";
/** Integração com chaveiro: algum segredo `keyRing` (várias chaves nomeadas, a principal e o rodízio). */
export declare function isKeyRingDefinition(definition: Pick<IntegrationDefinition, "secretFields">): boolean;
/** Id de uma chave nova do chaveiro. */
export declare const newApiKeyId: () => string;
