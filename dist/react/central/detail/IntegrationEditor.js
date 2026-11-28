"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { cn } from "../../lib/utils.js";
import { findMissingConditionalField } from "../../../index.js";
import { buildIntegrationUpdateSchema } from "../../../core/schemas.js";
import { integrationErrorMessage, useUpdateIntegration } from "../../hooks/useIntegrations.js";
import { useScrollViewportHeight } from "../../hooks/useScrollViewportHeight.js";
import { useMediaQuery } from "../../hooks/useMediaQuery.js";
import { FULL_CAPABILITIES } from "../../../core/dto.js";
import { clientDefinition, integrationPagePath, useClientAdapter, useIntegrationsContext } from "../../provider.js";
import { IntegrationTabRouteProvider } from "../tabs/useIntegrationTab.js";
import { buildIntegrationPatch, draftFrom } from "./draft.js";
import { EditorForm } from "./EditorForm.js";
import { ExplorerPane } from "./ExplorerPane.js";
import { IntegrationDebugDialog } from "../IntegrationDebugDialog.js";
import { DEBUG_DIALOG_MEDIA_QUERY, IntegrationDebugToggleProvider } from "./debug-toggle-context.js";
import { LogsPanel } from "./LogsPanel.js";
import { useLogsMaximized } from "./useLogsMaximized.js";
export function IntegrationEditor({ id, data }) {
    // A definição vem da API (vale também para as integrações criadas em tempo de execução); sem ela,
    // a do registro do app.
    const { registry, tabRoute } = useIntegrationsContext();
    const def = (data.definition ?? registry.get(id) ?? clientDefinition(id));
    const tabRouteValue = useMemo(() => ({ hook: tabRoute, basePath: integrationPagePath(registry, def) }), [tabRoute, registry, def]);
    const Editor = useClientAdapter(def)?.editor ?? EditorForm;
    const capabilities = data.capabilities ?? FULL_CAPABILITIES;
    const mutation = useUpdateIntegration(id);
    const [draft, setDraft] = useState(() => draftFrom(data));
    // Explorador substitui o formulário na coluna da esquerda (o debug segue à direita).
    const [exploring, setExploring] = useState(false);
    const gridRef = useRef(null);
    // Logs de debug (sempre ativos) abertos pelo botão do título: começam fechados e abrir/fechar não grava nada.
    const [debugOpen, setDebugOpen] = useState(false);
    const [openFor, setOpenFor] = useState(id);
    // Ajuste durante o render (sem efeito): outra integração fecha os logs.
    if (openFor !== id) {
        setOpenFor(id);
        setDebugOpen(false);
    }
    // Tela estreita: os logs abrem na janela; a coluna ao lado do formulário só existe a partir de `xl`.
    const narrow = useMediaQuery(DEBUG_DIALOG_MEDIA_QUERY);
    const columnOpen = debugOpen && !narrow;
    const panelId = useId();
    // Debug ocupa exatamente a área visível do <main> rolável: a última linha sempre aparece.
    const debugHeight = useScrollViewportHeight(gridRef, columnOpen);
    const { logsCardRef, logsMaximized, setLogsMaximized } = useLogsMaximized(columnOpen);
    const debugToggle = useMemo(() => ({ available: capabilities.logs, open: debugOpen, toggle: () => setDebugOpen((open) => !open), panelId }), [capabilities.logs, debugOpen, panelId]);
    const patch = useMemo(() => buildIntegrationPatch(def.publicFields, data, draft), [data, def.publicFields, draft]);
    const dirty = Object.keys(patch).length > 0;
    /** Salva o rascunho; `true` se salvou. */
    const save = async () => {
        const parsed = buildIntegrationUpdateSchema(def).safeParse(patch);
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message ?? "Revise os campos destacados");
            return false;
        }
        // Mesma regra do servidor: o modo escolhido exige o próprio campo obrigatório.
        const missing = findMissingConditionalField(def.publicFields, draft.publicValues, Object.keys(patch.publicValues ?? {}));
        if (missing) {
            toast.error(`${missing.label}: preenchimento obrigatório`);
            return false;
        }
        try {
            const saved = await mutation.mutateAsync(patch);
            setDraft(draftFrom(saved));
            toast.success(`${def.name} salva`);
            return true;
        }
        catch (error) {
            toast.error(integrationErrorMessage(error, "Não foi possível salvar a integração"));
            return false;
        }
    };
    return (_jsx(IntegrationTabRouteProvider, { value: tabRouteValue, children: _jsxs(IntegrationDebugToggleProvider, { value: debugToggle, children: [_jsxs("div", { ref: gridRef, className: cn("grid items-start gap-6", columnOpen && "xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"), children: [_jsx(AnimatePresence, { mode: "wait", initial: false, children: exploring && data.swaggerUrl ? (_jsx(ExplorerPane, { id: id, integrationName: def.name, swaggerUrl: data.swaggerUrl, onBack: () => setExploring(false) }, "explorer")) : (_jsx(Editor, { def: def, data: data, draft: draft, setDraft: setDraft, dirty: dirty, pending: mutation.isPending, onSave: save, onUndo: () => setDraft(draftFrom(data)), onExplore: () => setExploring(true), readOnly: !capabilities.edit, capabilities: capabilities }, "form")) }), _jsx(LogsPanel, { id: id, visible: columnOpen, debugHeight: debugHeight, logsCardRef: logsCardRef, maximized: logsMaximized, onMaximizedChange: setLogsMaximized, onClose: () => setDebugOpen(false), panelId: panelId })] }), _jsx(IntegrationDebugDialog, { integrationId: debugOpen && narrow ? id : null, onOpenChange: (open) => !open && setDebugOpen(false) })] }) }));
}
