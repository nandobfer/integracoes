"use client";
import {
  useMediaQuery
} from "./chunk-OU7EHXGC.js";
import {
  useScrollViewportHeight
} from "./chunk-YW2RH4NZ.js";
import {
  useLogsMaximized
} from "./chunk-Q2WFC2WP.js";
import {
  EditorForm
} from "./chunk-4ERQKWLL.js";
import {
  ExplorerPane
} from "./chunk-7L53GRC4.js";
import {
  LogsPanel
} from "./chunk-GKJDTLVG.js";
import {
  IntegrationDebugDialog
} from "./chunk-TC4QJ2S7.js";
import {
  buildIntegrationPatch,
  draftFrom
} from "./chunk-5T6WZNXN.js";
import {
  DEBUG_DIALOG_MEDIA_QUERY,
  IntegrationDebugToggleProvider
} from "./chunk-SRCYOAI6.js";
import {
  integrationErrorMessage,
  useUpdateIntegration
} from "./chunk-G3VHPUDQ.js";
import {
  useClientAdapter
} from "./chunk-BKTMTSRT.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/detail/IntegrationEditor.tsx
import { useId, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { findMissingConditionalField } from "@nandobfer/integracoes/modules/index";
import { buildIntegrationUpdateSchema } from "@nandobfer/integracoes/modules/core/schemas";
import { jsx, jsxs } from "react/jsx-runtime";
function IntegrationEditor({ id, data }) {
  const def = data.definition;
  const Editor = useClientAdapter(def)?.editor ?? EditorForm;
  const mutation = useUpdateIntegration(id);
  const [draft, setDraft] = useState(() => draftFrom(data));
  const [exploring, setExploring] = useState(false);
  const gridRef = useRef(null);
  const [debugOpen, setDebugOpen] = useState(false);
  const [openFor, setOpenFor] = useState(id);
  if (openFor !== id) {
    setOpenFor(id);
    setDebugOpen(false);
  }
  if (!data.debugMode && debugOpen) setDebugOpen(false);
  const narrow = useMediaQuery(DEBUG_DIALOG_MEDIA_QUERY);
  const columnOpen = debugOpen && !narrow;
  const panelId = useId();
  const debugHeight = useScrollViewportHeight(gridRef, columnOpen);
  const { logsCardRef, logsMaximized, setLogsMaximized } = useLogsMaximized(columnOpen);
  const debugToggle = useMemo(
    () => ({ available: data.debugMode, open: debugOpen, toggle: () => setDebugOpen((open) => !open), panelId }),
    [data.debugMode, debugOpen, panelId]
  );
  const patch = useMemo(() => buildIntegrationPatch(def.publicFields, data, draft), [data, def.publicFields, draft]);
  const dirty = Object.keys(patch).length > 0;
  const save = async () => {
    const parsed = buildIntegrationUpdateSchema(def).safeParse(patch);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revise os campos destacados");
      return false;
    }
    const missing = findMissingConditionalField(def.publicFields, draft.publicValues, Object.keys(patch.publicValues ?? {}));
    if (missing) {
      toast.error(`${missing.label}: preenchimento obrigat\xF3rio`);
      return false;
    }
    try {
      const saved = await mutation.mutateAsync(patch);
      setDraft(draftFrom(saved));
      toast.success(`${def.name} salva`);
      return true;
    } catch (error) {
      toast.error(integrationErrorMessage(error, "N\xE3o foi poss\xEDvel salvar a integra\xE7\xE3o"));
      return false;
    }
  };
  return /* @__PURE__ */ jsxs(IntegrationDebugToggleProvider, { value: debugToggle, children: [
    /* @__PURE__ */ jsxs(
      "div",
      {
        ref: gridRef,
        className: cn(
          "grid items-start gap-6",
          columnOpen && "xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        ),
        children: [
          /* @__PURE__ */ jsx(AnimatePresence, { mode: "wait", initial: false, children: exploring && data.swaggerUrl ? /* @__PURE__ */ jsx(
            ExplorerPane,
            {
              id,
              integrationName: def.name,
              swaggerUrl: data.swaggerUrl,
              onBack: () => setExploring(false)
            },
            "explorer"
          ) : /* @__PURE__ */ jsx(
            Editor,
            {
              def,
              data,
              draft,
              setDraft,
              dirty,
              pending: mutation.isPending,
              onSave: save,
              onUndo: () => setDraft(draftFrom(data)),
              onExplore: () => setExploring(true)
            },
            "form"
          ) }),
          /* @__PURE__ */ jsx(
            LogsPanel,
            {
              id,
              visible: columnOpen,
              debugHeight,
              logsCardRef,
              maximized: logsMaximized,
              onMaximizedChange: setLogsMaximized,
              onClose: () => setDebugOpen(false),
              panelId
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsx(
      IntegrationDebugDialog,
      {
        integrationId: debugOpen && narrow ? id : null,
        onOpenChange: (open) => !open && setDebugOpen(false)
      }
    )
  ] });
}

export {
  IntegrationEditor
};
