"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import Fuse from "fuse.js";
import { motion } from "framer-motion";
import { Cpu, RefreshCw, Search } from "lucide-react";
import { Button } from "../../../../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeaderWithActions, CardTitle } from "../../../../../react/ui/card.js";
import { Input } from "../../../../../react/ui/input.js";
import { Skeleton } from "../../../../../react/ui/skeleton.js";
import { EmptyState } from "../../../../../react/feedback/EmptyState.js";
import { ErrorState } from "../../../../../react/feedback/ErrorState.js";
import { usePageVirtualizer } from "../../../../../react/hooks/usePageVirtualizer.js";
import { apiErrorMessage } from "../../../../../react/runtime.js";
import { isAiDecisionProviderId } from "../../../ai/providers.js";
import { useAiModelsByModality, useRefreshAiModels } from "../hooks/useAi.js";
import { DecisionBadge, modelOptionKey, PartialModelsError } from "./ModelFields.js";
const ROW_HEIGHT = 52;
const MODALITIES = ["text", "decision"];
/**
 * Modelos disponíveis no provedor (somente leitura, com busca): os de texto e os de decisão (OPE-268), estes com o selo
 * "Decisão" e os limites. Lista longa: virtualizada.
 */
export function AiModelsCard({ provider, dirty }) {
    const models = useAiModelsByModality(provider, MODALITIES, !dirty);
    const refresh = useRefreshAiModels(provider, isAiDecisionProviderId(provider));
    const [term, setTerm] = useState("");
    const fuse = useMemo(() => new Fuse(models.data ?? [], { keys: ["name", "id", "group"], threshold: 0.35, ignoreLocation: true }), [models.data]);
    const visible = term.trim() ? fuse.search(term.trim()).map((result) => result.item) : (models.data ?? []);
    const { anchorRef, items, padTop, padBottom } = usePageVirtualizer({ count: visible.length, estimateSize: ROW_HEIGHT });
    return (_jsxs(Card, { children: [_jsxs(CardHeaderWithActions, { actions: _jsxs(Button, { type: "button", variant: "ghost", size: "sm", className: "gap-1.5", onClick: () => void refresh(), disabled: dirty || models.isFetching, children: [_jsx(motion.span, { animate: { rotate: models.isFetching ? 360 : 0 }, transition: models.isFetching ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0.2 }, className: "inline-flex", children: _jsx(RefreshCw, { className: "h-4 w-4", "aria-hidden": true }) }), "Atualizar"] }), children: [_jsxs(CardTitle, { className: "text-base", children: ["Modelos dispon\u00EDveis", models.data ? _jsx("span", { className: "ml-2 font-mono text-xs text-muted-foreground", children: models.data.length }) : null] }), _jsx(CardDescription, { children: "Os modelos s\u00E3o escolhidos em cada agente (aba da p\u00E1gina Agentes)." })] }), _jsx(CardContent, { className: "space-y-3", children: dirty ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "Salve as altera\u00E7\u00F5es para listar os modelos com a nova configura\u00E7\u00E3o." })) : models.isLoading ? (_jsx(Skeleton, { className: "h-40 w-full" })) : models.isError ? (_jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel listar os modelos", description: apiErrorMessage(models.error, "Confira a configuração e teste a conexão."), onRetry: () => void models.refetch() })) : (models.data ?? []).length === 0 && models.partialError ? (_jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel listar os modelos", description: apiErrorMessage(models.partialError.error, "Confira a configuração e teste a conexão."), onRetry: () => void models.retryFailed() })) : (models.data ?? []).length === 0 ? (_jsx(EmptyState, { icon: Cpu, title: "Nenhum modelo dispon\u00EDvel", description: "Conecte um provedor ou habilite modelos no servi\u00E7o." })) : (_jsxs(_Fragment, { children: [models.partialError && _jsx(PartialModelsError, { partial: models.partialError, onRetry: models.retryFailed }), _jsxs("div", { className: "relative", children: [_jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground", "aria-hidden": true }), _jsx(Input, { value: term, onChange: (event) => setTerm(event.target.value), placeholder: "Buscar modelo", "aria-label": "Buscar modelo", className: "pl-9" })] }), _jsxs("div", { ref: anchorRef, className: "rounded-md border", role: "list", "aria-label": "Modelos", children: [visible.length === 0 && _jsx("p", { className: "p-4 text-center text-sm text-muted-foreground", children: "Nenhum modelo encontrado" }), _jsx("div", { style: { paddingTop: padTop, paddingBottom: padBottom }, children: items.map((item) => {
                                        const model = visible[item.index];
                                        if (!model)
                                            return null;
                                        return _jsx(ModelRow, { model: model }, modelOptionKey(model));
                                    }) })] })] })) })] }));
}
/** Limites do modelo de decisão que não aparecem nas outras colunas (perguntas por chamada e preço). */
function decisionLimits(decision) {
    const parts = [];
    if (decision.maxQuestions !== null)
        parts.push(`até ${decision.maxQuestions.toLocaleString("pt-BR")} perguntas`);
    if (decision.inputPricePerMillionUsd !== null)
        parts.push(`US$ ${decision.inputPricePerMillionUsd.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}/M`);
    if (decision.requestPriceUsd !== null && decision.requestPriceUsd > 0)
        parts.push(`US$ ${decision.requestPriceUsd.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}/chamada`);
    return parts.join(" · ");
}
function ModelRow({ model }) {
    return (_jsxs("div", { role: "listitem", className: "flex items-center gap-3 border-b px-3 last:border-b-0", style: { height: ROW_HEIGHT }, children: [_jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-sm font-medium", children: model.name }), _jsx("span", { className: "block truncate font-mono text-[11px] text-muted-foreground", children: model.id })] }), model.variants.length > 0 && _jsx("span", { className: "hidden shrink-0 text-[11px] text-muted-foreground sm:inline", children: model.variants.join(" · ") }), model.decision && _jsx("span", { className: "hidden shrink-0 text-[11px] text-muted-foreground sm:inline", children: decisionLimits(model.decision) }), model.modality === "decision" && _jsx(DecisionBadge, {}), model.contextWindow && _jsxs("span", { className: "shrink-0 font-mono text-[11px] text-muted-foreground", children: [Math.round(model.contextWindow / 1000), "k"] }), model.free && _jsx("span", { className: "shrink-0 rounded bg-primary/15 px-1.5 text-[10px] font-medium text-primary", children: "gr\u00E1tis" })] }));
}
