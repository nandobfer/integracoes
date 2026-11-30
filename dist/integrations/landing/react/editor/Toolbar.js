"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useId } from "react";
import { AlertTriangle, Check, CloudOff, Loader2, Maximize2, Minimize2, Redo2, Send, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "../../../../react/ui/button.js";
import { Label } from "../../../../react/ui/label.js";
import { OptionTabs } from "../../../../react/ui/option-tabs.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../react/ui/select.js";
import { Switch } from "../../../../react/ui/switch.js";
import { useLandingEditor } from "./controller.js";
import { LANDING_ZOOM_LEVELS } from "./PreviewFrame.js";
/**
 * Barra do editor: desfazer/refazer, Desktop/Celular, zoom, "Mostrar editáveis", "Animações" (ligar ou pausar o
 * movimento da página na prévia), salvamento, presença e publicação.
 */
const ZOOM_OPTIONS = [{ value: "ajustar", label: "Ajustar à largura" }, ...LANDING_ZOOM_LEVELS.map((level) => ({ value: String(level), label: `${Math.round(level * 100)}%` }))];
export function stepZoom(zoom, scale, direction) {
    const current = zoom === "ajustar" ? scale : zoom;
    if (direction > 0)
        return LANDING_ZOOM_LEVELS.find((level) => level > current + 0.001) ?? LANDING_ZOOM_LEVELS[LANDING_ZOOM_LEVELS.length - 1];
    return [...LANDING_ZOOM_LEVELS].reverse().find((level) => level < current - 0.001) ?? LANDING_ZOOM_LEVELS[0];
}
export function SaveIndicator() {
    const editor = useLandingEditor();
    if (!editor.canEdit)
        return null;
    if (editor.saveStatus === "erro")
        return (_jsxs(Button, { type: "button", size: "sm", variant: "ghost", className: "text-destructive hover:text-destructive", onClick: editor.retrySave, children: [_jsx(CloudOff, { "aria-hidden": true }), "Erro ao salvar \u2014 tentar novamente"] }));
    const saving = editor.saveStatus === "salvando" || editor.saveStatus === "pendente";
    return (_jsxs("span", { role: "status", "aria-live": "polite", className: "inline-flex items-center gap-1.5 text-xs text-muted-foreground", "data-testid": "landing-save-status", children: [saving ? _jsx(Loader2, { "aria-hidden": true, className: "size-3.5 animate-spin motion-reduce:animate-none" }) : _jsx(Check, { "aria-hidden": true, className: "size-3.5" }), saving ? "Salvando…" : "Salvo"] }));
}
export function Toolbar({ scale, fullscreen, onFullscreen, onPublish, onDiscard, presence }) {
    const editor = useLandingEditor();
    const editablesId = useId();
    const animationsId = useId();
    const publishInfoId = useId();
    const canPublish = editor.abilities.publicar;
    return (_jsxs("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2", role: "toolbar", "aria-label": "Editor da p\u00E1gina de apresenta\u00E7\u00E3o", children: [editor.canEdit && (_jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": "Desfazer (Ctrl+Z)", title: "Desfazer (Ctrl+Z)", disabled: !editor.canUndo, onClick: editor.undo, children: _jsx(Undo2, { "aria-hidden": true }) }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": "Refazer (Ctrl+Shift+Z)", title: "Refazer (Ctrl+Shift+Z)", disabled: !editor.canRedo, onClick: editor.redo, children: _jsx(Redo2, { "aria-hidden": true }) })] })), _jsx(OptionTabs, { options: [
                    { value: "desktop", label: "Desktop" },
                    { value: "celular", label: "Celular" },
                ], value: editor.device, onChange: editor.setDevice, "aria-label": "Largura da pr\u00E9via", size: "xs" }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": "Zoom \u2212", title: "Zoom \u2212", disabled: editor.zoom !== "ajustar" && editor.zoom <= LANDING_ZOOM_LEVELS[0], onClick: () => editor.setZoom(stepZoom(editor.zoom, scale, -1)), children: _jsx(ZoomOut, { "aria-hidden": true }) }), _jsxs(Select, { value: String(editor.zoom), onValueChange: (value) => editor.setZoom(value === "ajustar" ? "ajustar" : Number(value)), children: [_jsx(SelectTrigger, { className: "h-8 w-56", "aria-label": "N\u00EDvel de zoom", children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: ZOOM_OPTIONS.map((option) => (_jsx(SelectItem, { value: option.value, children: option.value === "ajustar" ? `${option.label} (${Math.round(scale * 100)}%)` : option.label }, option.value))) })] }), _jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": "Zoom +", title: "Zoom +", disabled: editor.zoom !== "ajustar" && editor.zoom >= LANDING_ZOOM_LEVELS[LANDING_ZOOM_LEVELS.length - 1], onClick: () => editor.setZoom(stepZoom(editor.zoom, scale, 1)), children: _jsx(ZoomIn, { "aria-hidden": true }) })] }), editor.canEdit && (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Switch, { id: editablesId, checked: editor.showEditables, onCheckedChange: editor.setShowEditables }), _jsx(Label, { htmlFor: editablesId, className: "text-sm", children: "Mostrar edit\u00E1veis" })] })), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Switch, { id: animationsId, checked: editor.animations, onCheckedChange: editor.setAnimations }), _jsx(Label, { htmlFor: animationsId, className: "text-sm", children: "Anima\u00E7\u00F5es" })] }), _jsx(SaveIndicator, {}), editor.cssFailed && (_jsxs("span", { className: "inline-flex items-center gap-1 text-xs text-warning", role: "status", children: [_jsx(AlertTriangle, { "aria-hidden": true, className: "size-3.5" }), "Estilo do rascunho desatualizado"] })), !editor.canEdit && _jsx("span", { className: "text-xs text-muted-foreground", children: "Somente leitura: pr\u00E9via da vers\u00E3o vigente." }), _jsxs("div", { className: "ml-auto flex flex-wrap items-center gap-2", children: [presence, _jsx(Button, { type: "button", size: "icon", variant: "ghost", "aria-label": fullscreen ? "Sair da tela cheia" : "Tela cheia", title: fullscreen ? "Sair da tela cheia" : "Tela cheia", onClick: onFullscreen, children: fullscreen ? _jsx(Minimize2, { "aria-hidden": true }) : _jsx(Maximize2, { "aria-hidden": true }) }), editor.canEdit && (_jsxs(_Fragment, { children: [canPublish && (_jsxs(Button, { type: "button", size: "sm", variant: "outline", onClick: onDiscard, children: [_jsx(Undo2, { "aria-hidden": true }), "Descartar o rascunho"] })), _jsxs("div", { className: "flex flex-col items-end", children: [_jsxs(Button, { type: "button", size: "sm", disabled: !canPublish, "aria-describedby": canPublish ? undefined : publishInfoId, onClick: onPublish, children: [_jsx(Send, { "aria-hidden": true }), "Publicar nova vers\u00E3o"] }), !canPublish && (_jsx("span", { id: publishInfoId, className: "text-xs text-muted-foreground", children: "Voc\u00EA edita o rascunho, mas n\u00E3o tem permiss\u00E3o para publicar." }))] })] }))] })] }));
}
