"use client";
import {
  AiProviderEditorForm
} from "./chunk-2UPEP5OC.js";
import {
  defineIntegrationClient
} from "./chunk-AT6RB5DF.js";
import {
  AiEditorForm
} from "./chunk-MUGIQEMQ.js";

// src/integrations/ia/react.tsx
import { AI_CUSTOM_PROVIDER_KIND } from "@nandobfer/integracoes/modules/integrations/ia/custom/pure";
import { AI_HUB_ID } from "@nandobfer/integracoes/modules/integrations/ia/index";
import { jsx } from "react/jsx-runtime";
var PROVIDER_IDS = ["ai_opencode", "ai_gemini", "ai_anthropic", "ai_openai", "ai_deepseek", "ai_opencode_go", "ai_command_code", "ai_jev"];
function aiClientAdapters(options = {}) {
  const { tabs, aliases, useHubEffects, providerTabs, hubPages } = options;
  const Hub = (props) => /* @__PURE__ */ jsx(AiEditorForm, { ...props, tabs, aliases, useHubEffects });
  const Provider = (props) => /* @__PURE__ */ jsx(AiProviderEditorForm, { ...props, providerTabs });
  return [
    defineIntegrationClient({ id: AI_HUB_ID, editor: Hub, pages: hubPages }),
    ...PROVIDER_IDS.map((id) => defineIntegrationClient({ id, editor: Provider })),
    defineIntegrationClient({ kind: AI_CUSTOM_PROVIDER_KIND, editor: Provider })
  ];
}

export {
  aiClientAdapters
};
