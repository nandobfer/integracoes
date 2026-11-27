// src/integrations/ia/ai/errors.ts
var AiProviderError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "AiProviderError";
  }
};

export { AiProviderError };
