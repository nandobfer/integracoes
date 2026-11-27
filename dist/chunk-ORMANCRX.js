import { defineIntegration } from './chunk-MIQ6VNEW.js';

// src/integrations/smtp/index.ts
var SMTP_INTEGRATION_ID = "smtp";
function smtpIntegration(options = {}) {
  const { fromPlaceholder = "App <nao-responda@exemplo.com>", ...overrides } = options;
  return defineIntegration({
    id: SMTP_INTEGRATION_ID,
    name: "SMTP",
    description: "Envio de e-mails transacionais",
    defaultEnvironment: "interno",
    streamsDebugOverPusher: true,
    publicFields: [
      { key: "host", label: "Host", kind: "text", required: true },
      { key: "port", label: "Porta", kind: "number", defaultValue: 587, min: 1, max: 65535, required: true },
      { key: "user", label: "Usu\xE1rio", kind: "text" },
      { key: "from", label: "Remetente", kind: "text", placeholder: fromPlaceholder }
    ],
    secretFields: [{ key: "password", label: "Senha" }],
    ...overrides
  });
}

export { SMTP_INTEGRATION_ID, smtpIntegration };
