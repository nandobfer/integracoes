"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { urlFilterCodecs, useUrlFilters } from "../../react/hooks/useUrlFilters.js";
import { useTargetProps } from "../../react/provider.js";
import { GUIAS_INTEGRATION_ID } from "./index.js";
import { GuideDetailView } from "./ui/GuideDetailView.js";
import { GuidesList } from "./ui/GuidesList.js";
import { useGuidesRealtime } from "./ui/hooks.js";
import { GuiasOptionsProvider } from "./ui/options.js";
/**
 * Telas dos Guias: a lista (filtro de situação na URL) e o guia aberto (`?guia=`), com rascunho, passos, prévia,
 * publicação versionada, histórico, "Tornar ativa", ativar e arquivar. Sem permissão de editar, tudo fica somente
 * leitura. O app injeta os campos de cada passo, a prévia do conteúdo, a abertura na tela real e os textos.
 */
export * from "./ui/hooks.js";
export { GuideDetailView, GuideHistory, GuideStatusControls, GuideVersionModal } from "./ui/GuideDetailView.js";
export { GuideEditor, GuidePublishDialog } from "./ui/GuideEditor.js";
export { GuidesList, NewGuideDialog } from "./ui/GuidesList.js";
export { formatGuideDateTime, GuiasOptionsProvider, useGuiasOptions } from "./ui/options.js";
const SITUATIONS = ["todos", "ativos", "inativos", "arquivados"];
const DEFAULTS = { guia: "", situacao: "todos" };
const SCHEMA = { guia: urlFilterCodecs.string(), situacao: urlFilterCodecs.string(SITUATIONS) };
/** Card dos guias: lista ou o guia aberto, com a URL como fonte única. */
export function GuidesCard({ readOnly = false, options }) {
    const canEdit = !readOnly;
    const [filters, setFilters] = useUrlFilters(DEFAULTS, SCHEMA);
    const target = useTargetProps("guias.lista");
    useGuidesRealtime();
    return (_jsx(GuiasOptionsProvider, { options: options, children: _jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.05 }, ...target, children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: filters.guia ? (_jsx(motion.div, { initial: { opacity: 0, x: 12 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -12 }, transition: { duration: 0.18 }, children: _jsx(GuideDetailView, { id: filters.guia, canEdit: canEdit, onBack: () => setFilters((current) => ({ ...current, guia: "" })) }) }, `guia-${filters.guia}`)) : (_jsx(motion.div, { initial: { opacity: 0, x: -12 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 12 }, transition: { duration: 0.18 }, children: _jsx(GuidesList, { situacao: filters.situacao, onSituacao: (situacao) => setFilters((current) => ({ ...current, situacao })), canEdit: canEdit, onOpen: (id) => setFilters((current) => ({ ...current, guia: id })) }) }, "lista")) }) }) }));
}
/** Adaptador de cliente: o card dos guias no editor padrão (acima dos campos da janela do guia). */
export function guiasClient(options) {
    return defineIntegrationClient({ id: GUIAS_INTEGRATION_ID, cards: ({ readOnly }) => _jsx(GuidesCard, { readOnly: readOnly, options: options }) });
}
