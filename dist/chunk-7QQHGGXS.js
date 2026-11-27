import { defineIntegration } from './chunk-MIQ6VNEW.js';

// src/integrations/github/index.ts
var GITHUB_INTEGRATION_ID = "github";
var GITHUB_DEFAULT_API_URL = "https://api.github.com";
function githubIntegration(overrides = {}) {
  return defineIntegration({
    id: GITHUB_INTEGRATION_ID,
    name: "GitHub",
    description: "Reposit\xF3rios, issues e pull requests pela API do GitHub",
    defaultEnvironment: "externo",
    streamsDebugOverPusher: true,
    publicFields: [
      {
        key: "apiUrl",
        label: "URL da API",
        description: "GitHub.com usa https://api.github.com",
        kind: "url",
        defaultValue: GITHUB_DEFAULT_API_URL,
        placeholder: GITHUB_DEFAULT_API_URL,
        required: true
      }
    ],
    secretFields: [
      {
        key: "token",
        label: "Token de acesso (PAT)",
        description: "Fine-grained: Issues (leitura e escrita), Contents, Pull requests e Metadata (leitura). Cl\xE1ssico: escopo repo.",
        required: true
      }
    ],
    ...overrides
  });
}

export { GITHUB_DEFAULT_API_URL, GITHUB_INTEGRATION_ID, githubIntegration };
