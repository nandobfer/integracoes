"use client";
"use client";
import {
  CronsEditorForm
} from "../chunk-LCNAR6O3.js";
import "../chunk-RVUDUPPV.js";
import {
  defineIntegrationClient
} from "../chunk-YPY36ZQM.js";

// src/integrations/crons/index.ts
var CRONS_ID = "crons";

// src/integrations/crons/react.tsx
import { jsx } from "react/jsx-runtime";
function cronsClient(options = {}) {
  const tabs = options.tabs ?? [];
  const Editor = (props) => /* @__PURE__ */ jsx(CronsEditorForm, { ...props, extraTabs: tabs });
  return defineIntegrationClient({ id: CRONS_ID, editor: Editor });
}
export {
  CronsEditorForm,
  cronsClient
};
