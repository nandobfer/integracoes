import { randomBytes } from 'crypto';

// src/server/key-ring.ts
function isKeyRingDefinition(definition) {
  return definition.secretFields.some((field) => field.keyRing);
}
var newApiKeyId = () => `key_${randomBytes(9).toString("hex")}`;

export { isKeyRingDefinition, newApiKeyId };
