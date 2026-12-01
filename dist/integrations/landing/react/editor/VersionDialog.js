"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { ArchiveRestore } from "lucide-react";
import { apiErrorMessage } from "../../../../react/runtime.js";
import { Button } from "../../../../react/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../react/ui/dialog.js";
import { OptionTabs } from "../../../../react/ui/option-tabs.js";
import { Skeleton } from "../../../../react/ui/skeleton.js";
import { LandingDocumentView, LandingEditorBridgeContext } from "../../render.js";
import { useLandingVersionDocument } from "./api.js";
import { useLandingEditor } from "./controller.js";
import { PreviewFrame } from "./PreviewFrame.js";
import { useLandingCss } from "./useLandingCss.js";
/** "Ver" do histórico: a versão publicada na prévia (somente leitura), com "Restaurar no rascunho" para quem edita. */
export function VersionDialog({ versao, onClose, onRestore, restoring }) {
    const editor = useLandingEditor();
    const query = useLandingVersionDocument(versao);
    const [device, setDevice] = useState("desktop");
    const data = query.data;
    const options = editor.options;
    const { css } = useLandingCss(data?.conteudo, editor.model);
    return (_jsx(Dialog, { open: versao !== null, onOpenChange: (open) => !open && onClose(), children: _jsxs(DialogContent, { className: "flex h-[85vh] max-w-6xl flex-col gap-3", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: `Versão ${versao ?? ""}` }), _jsx(DialogDescription, { children: data ? `Publicada em ${new Date(data.publicadoEm).toLocaleString("pt-BR")}${data.publicadoPorNome ? ` por ${data.publicadoPorNome}` : ""}${data.notas ? ` · ${data.notas}` : ""}` : "Carregando…" })] }), _jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx(OptionTabs, { options: [
                                { value: "desktop", label: "Desktop" },
                                { value: "celular", label: "Celular" },
                            ], value: device, onChange: setDevice, "aria-label": "Largura da pr\u00E9via", size: "xs" }), onRestore && data && (_jsxs(Button, { type: "button", disabled: restoring === data.versao, onClick: () => onRestore(data.versao), children: [_jsx(ArchiveRestore, { "aria-hidden": true }), restoring === data.versao ? "Restaurando…" : "Restaurar no rascunho"] }))] }), _jsx("div", { className: "min-h-0 flex-1 overflow-hidden rounded-md border", children: query.isError ? (_jsx("p", { role: "alert", className: "p-4 text-sm text-destructive", children: apiErrorMessage(query.error, "Não foi possível carregar a versão.") })) : data ? (_jsx(PreviewFrame, { device: device, zoom: "ajustar", css: css, bodyClassName: options.previewClassName, editableMode: false, label: `Prévia da versão ${data.versao}`, children: _jsx(LandingEditorBridgeContext.Provider, { value: null, children: _jsx(LandingDocumentView, { model: options.model, view: options.view, document: data.conteudo, context: editor.previewContext }) }) })) : (_jsx(Skeleton, { className: "h-full w-full" })) })] }) }));
}
