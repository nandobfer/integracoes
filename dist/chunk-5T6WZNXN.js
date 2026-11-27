"use client";

// src/react/central/detail/draft.ts
import { isCardManagedField } from "@nandobfer/integracoes/modules/index";
function draftFrom(detail) {
  const publicValues = {};
  for (const [key, value] of Object.entries(detail.publicValues)) publicValues[key] = value ?? "";
  return { environment: detail.environment, debugMode: detail.debugMode, swaggerUrl: detail.swaggerUrl ?? "", publicValues, secrets: {} };
}
function buildIntegrationPatch(fields, detail, draft) {
  const patch = {};
  if (draft.environment !== detail.environment) patch.environment = draft.environment;
  if (draft.debugMode !== detail.debugMode) patch.debugMode = draft.debugMode;
  if (!detail.swaggerUrlManaged && draft.swaggerUrl.trim() !== (detail.swaggerUrl ?? "")) patch.swaggerUrl = draft.swaggerUrl.trim();
  const publicValues = {};
  for (const field of fields) {
    if (isCardManagedField(field)) continue;
    const current = draft.publicValues[field.key];
    const saved = detail.publicValues[field.key] ?? "";
    if (JSON.stringify(current) === JSON.stringify(saved)) continue;
    if (field.kind === "number") {
      if (current === "" || current === void 0) continue;
      publicValues[field.key] = Number(current);
    } else {
      publicValues[field.key] = current;
    }
  }
  if (Object.keys(publicValues).length > 0) patch.publicValues = publicValues;
  const secrets = Object.fromEntries(Object.entries(draft.secrets).filter(([, action]) => action !== void 0));
  if (Object.keys(secrets).length > 0) patch.secrets = secrets;
  return patch;
}
var cardMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: "easeOut" }
};

export {
  draftFrom,
  buildIntegrationPatch,
  cardMotion
};
