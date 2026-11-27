import { IntegrationDefinition } from '../core/definition.js';
import '../core/crons.js';
import '../core/schedule.js';
import '../core/fields.js';

/** Integração com chaveiro: algum segredo `keyRing` (várias chaves nomeadas, a principal e o rodízio). */
declare function isKeyRingDefinition(definition: Pick<IntegrationDefinition, "secretFields">): boolean;
/** Id de uma chave nova do chaveiro. */
declare const newApiKeyId: () => string;

export { isKeyRingDefinition, newApiKeyId };
