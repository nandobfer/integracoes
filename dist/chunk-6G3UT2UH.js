"use client";
import {
  CronsEditorForm
} from "./chunk-MN7OILFY.js";
import {
  defineIntegrationClient
} from "./chunk-AT6RB5DF.js";

// src/integrations/crons/react.tsx
import { CRONS_ID } from "@nandobfer/integracoes/modules/integrations/crons/index";
import { jsx } from "react/jsx-runtime";
function cronsClient(options = {}) {
  const tabs = options.tabs ?? [];
  const Editor = (props) => /* @__PURE__ */ jsx(CronsEditorForm, { ...props, extraTabs: tabs });
  return defineIntegrationClient({ id: CRONS_ID, editor: Editor });
}

export {
  cronsClient
};
