"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AnimatePresence, motion } from "framer-motion";
import { ImageUp, Info, Loader2, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { defineIntegrationClient } from "../../react/adapter.js";
import { cardMotion } from "../../react/central/detail/draft.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { cn } from "../../react/lib/utils.js";
import { useTargetProps } from "../../react/provider.js";
import { apiErrorMessage, integrationsApi, unwrapApi } from "../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog.js";
import { Button } from "../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { Input } from "../../react/ui/input.js";
import { Label } from "../../react/ui/label.js";
import { OptionTabs } from "../../react/ui/option-tabs.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { deriveTheme, themeContrast } from "./derive.js";
import { applyThemeMode, DEFAULT_THEME_MODE, readStoredThemeMode, resolveInitialThemeMode, resolveThemeMode, storeThemeMode, SYSTEM_DARK_QUERY, THEME_MODE_STORAGE_KEY, } from "./mode.js";
import { TEMA_INTEGRATION_ID, THEME_ASSET_MAX_BYTES, THEME_ASSET_TYPES, themeColorSchema, } from "./index.js";
export const themeKeys = { all: ["platform-theme"], settings: () => ["platform-theme", "settings"] };
const BASE = "/integrations/tema";
export function useThemeSettings() {
    return useQuery({ queryKey: themeKeys.settings(), queryFn: async () => unwrapApi((await integrationsApi().get(`${BASE}/settings`)).data) });
}
function useAfterSave(onSaved) {
    const queryClient = useQueryClient();
    return {
        success: (message) => {
            toast.success(message);
            void queryClient.invalidateQueries({ queryKey: themeKeys.all });
            onSaved?.();
        },
        failure: (error, fallback) => {
            toast.error(apiErrorMessage(error, fallback));
            void queryClient.invalidateQueries({ queryKey: themeKeys.all });
        },
    };
}
function useSaveThemeColor(onSaved) {
    const after = useAfterSave(onSaved);
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().patch(`${BASE}/settings`, input)).data),
        onSuccess: () => after.success("Cor da plataforma atualizada"),
        onError: (error) => after.failure(error, "Não foi possível salvar a cor"),
    });
}
function useSaveThemeDefaultMode(onSaved) {
    const after = useAfterSave(onSaved);
    return useMutation({
        mutationFn: async (input) => unwrapApi((await integrationsApi().patch(`${BASE}/mode`, input)).data),
        onSuccess: () => after.success("Modo padrão atualizado"),
        onError: (error) => after.failure(error, "Não foi possível salvar o modo padrão"),
    });
}
function useThemeAsset(asset, onSaved) {
    const after = useAfterSave(onSaved);
    const upload = useMutation({
        mutationFn: async (file) => {
            const form = new FormData();
            form.append("file", file);
            return unwrapApi((await integrationsApi().post(`${BASE}/assets/${asset}`, form)).data);
        },
        onSuccess: () => after.success("Arquivo de marca atualizado"),
        onError: (error) => after.failure(error, "Não foi possível enviar o arquivo"),
    });
    const reset = useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().delete(`${BASE}/assets/${asset}`)).data),
        onSuccess: () => after.success("Arquivo de fábrica restaurado"),
        onError: (error) => after.failure(error, "Não foi possível restaurar o arquivo"),
    });
    return { upload, reset };
}
function Confirm({ open, onOpenChange, title, description, confirmLabel, onConfirm }) {
    return (_jsx(AlertDialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: title }), _jsx(AlertDialogDescription, { children: description })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { onClick: onConfirm, children: confirmLabel })] })] }) }));
}
const formSchema = z.object({ primaria: themeColorSchema.shape.primaria.unwrap() });
const isHex = (value) => /^#[0-9a-f]{6}$/i.test(value.trim());
const noticeMotion = { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 }, transition: { duration: 0.18 } };
/**
 * Cor primária: seletor + hexadecimal, a prévia com a cor ainda não salva, "Voltar ao padrão", "Desfazer" e "Salvar"
 * (com confirmação: vale para todos na hora). A cor de fábrica é salva como `null`. Sem `<form>`: o card fica dentro
 * do formulário da integração.
 */
export function ThemeColorForm({ settings, readOnly, options }) {
    const fallback = options.defaultPrimary;
    const saved = settings.primaria ?? fallback;
    const form = useForm({ resolver: zodResolver(formSchema), defaultValues: { primaria: saved }, mode: "onChange" });
    const save = useSaveThemeColor(options.onSaved);
    const [confirming, setConfirming] = useState(false);
    const value = useWatch({ control: form.control, name: "primaria" });
    const preview = isHex(value) ? value.toUpperCase() : saved;
    const dirty = value.trim().toUpperCase() !== saved;
    const adjusted = options.isAdjusted ? options.isAdjusted(preview) : deriveTheme(preview, { defaultPrimary: fallback, hueShift: options.hueShift }).adjusted;
    const changed = { shouldDirty: true, shouldValidate: true };
    const error = form.formState.errors.primaria?.message;
    const Preview = options.preview;
    const requestSave = form.handleSubmit(() => setConfirming(true));
    const onHexKeyDown = (event) => {
        if (event.key !== "Enter")
            return;
        event.preventDefault();
        if (!readOnly && dirty && !error)
            void requestSave();
    };
    const persist = () => void save.mutateAsync({ primaria: preview === fallback ? null : preview, version: settings.version }).catch(() => undefined);
    return (_jsxs("div", { role: "group", "aria-label": "Cor da plataforma", className: "flex flex-col gap-5", children: [_jsxs("fieldset", { disabled: readOnly || save.isPending, className: "flex flex-col gap-2", children: [_jsx(Label, { htmlFor: "tema-primaria", children: "Cor prim\u00E1ria" }), _jsxs("div", { className: "flex items-start gap-2", children: [_jsx("input", { type: "color", "aria-label": "Escolher a cor prim\u00E1ria", value: preview.toLowerCase(), onChange: (event) => form.setValue("primaria", event.target.value.toUpperCase(), changed), className: "h-9 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-transparent" }), _jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [_jsx(Input, { id: "tema-primaria", "aria-invalid": Boolean(error) || undefined, ...form.register("primaria"), onKeyDown: onHexKeyDown }), error ? _jsx("p", { className: "text-xs text-destructive", children: error }) : _jsx("p", { className: "text-xs text-muted-foreground", children: options.primaryHelper ?? `De fábrica: ${fallback}.` })] })] })] }), _jsx(AnimatePresence, { initial: false, children: adjusted && (_jsxs(motion.div, { ...noticeMotion, role: "status", className: "flex gap-3 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm", children: [_jsx(Info, { className: "mt-0.5 h-4 w-4 shrink-0 text-primary", "aria-hidden": true }), _jsxs("div", { children: [_jsx("p", { className: "font-medium", children: "Cor ajustada para leitura" }), _jsx("p", { className: "text-muted-foreground", children: "O destaque do modo Escuro ficou mais claro que a cor escolhida para o texto sobre ele ter contraste de 4,5:1." })] })] }, "ajustada")) }), Preview ? _jsx(Preview, { primaria: preview }) : _jsx(ThemePreview, { primaria: preview, defaultPrimary: fallback, hueShift: options.hueShift }), !readOnly && (_jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => form.setValue("primaria", fallback, changed), disabled: preview === fallback || save.isPending, children: "Voltar ao padr\u00E3o" }), _jsx(Button, { type: "button", variant: "outline", onClick: () => form.reset({ primaria: saved }), disabled: !dirty || save.isPending, children: "Desfazer" }), _jsx(Button, { type: "button", disabled: !dirty || Boolean(error) || save.isPending, onClick: () => void requestSave(), children: save.isPending ? "Salvando…" : "Salvar" })] })), _jsx(Confirm, { open: confirming, onOpenChange: setConfirming, title: "Aplicar a nova cor?", description: "A cor vale na hora para todos. As telas abertas se atualizam sozinhas.", confirmLabel: "Aplicar cor", onConfirm: persist })] }));
}
export const THEME_DEFAULT_MODE_OPTIONS = [
    { value: "light", label: "Claro" },
    { value: "dark", label: "Escuro" },
    { value: "system", label: "Padrão do sistema" },
];
/** Modo padrão do app: Claro, Escuro ou o do sistema, com "Desfazer" e "Salvar" (confirmado; vale na hora). */
export function ThemeDefaultModeForm({ settings, readOnly, options }) {
    const saved = settings.modoPadrao;
    const [value, setValue] = useState(saved);
    const [confirming, setConfirming] = useState(false);
    const save = useSaveThemeDefaultMode(options.onSaved);
    const dirty = value !== saved;
    const persist = () => void save.mutateAsync({ modoPadrao: value, version: settings.modoVersion ?? 0 }).catch(() => undefined);
    return (_jsxs("div", { role: "group", "aria-label": "Modo padr\u00E3o", className: "flex flex-col gap-3", children: [_jsx(OptionTabs, { options: THEME_DEFAULT_MODE_OPTIONS, value: value, onChange: setValue, "aria-label": "Modo padr\u00E3o do app", disabled: readOnly || save.isPending, size: "md" }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [value === "system" ? "Acompanha o claro ou escuro do sistema operacional de cada pessoa. " : "", "Quem j\u00E1 escolheu Claro ou Escuro no pr\u00F3prio navegador continua no modo escolhido."] }), !readOnly && (_jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setValue(saved), disabled: !dirty || save.isPending, children: "Desfazer" }), _jsx(Button, { type: "button", disabled: !dirty || save.isPending, onClick: () => setConfirming(true), children: save.isPending ? "Salvando…" : "Salvar" })] })), _jsx(Confirm, { open: confirming, onOpenChange: setConfirming, title: "Aplicar o novo modo padr\u00E3o?", description: "Vale na hora para quem ainda n\u00E3o escolheu Claro ou Escuro no pr\u00F3prio navegador; as telas abertas se atualizam sozinhas. Quem j\u00E1 escolheu continua no modo escolhido.", confirmLabel: "Aplicar modo", onConfirm: persist })] }));
}
const ACCEPT = Object.keys(THEME_ASSET_TYPES).join(",");
/** Um arquivo de marca: a imagem atual (enviada ou de fábrica), arrastar/escolher para trocar e "Restaurar padrão". */
export function ThemeAssetField({ asset, value, options, readOnly }) {
    const { upload, reset } = useThemeAsset(asset.id, options.onSaved);
    const [confirming, setConfirming] = useState(false);
    const [dragging, setDragging] = useState(false);
    const input = useRef(null);
    const busy = upload.isPending || reset.isPending;
    const fallback = options.assets.find((item) => item.id === (asset.lightOf ?? asset.id))?.fallback ?? asset.fallback;
    const src = value.url ?? fallback;
    const darkened = value.url === null;
    const surface = options.assetSurfaceClass?.(asset) ?? (asset.lightOf ? "bg-white" : "bg-zinc-900");
    const send = (file) => {
        if (!file)
            return;
        if (!THEME_ASSET_TYPES[file.type] || file.size > THEME_ASSET_MAX_BYTES)
            return void toast.error("Envie uma imagem PNG, JPG, SVG ou WEBP de até 1 MB");
        upload.mutate(file);
    };
    const onDrop = (event) => {
        event.preventDefault();
        setDragging(false);
        if (!readOnly && !busy)
            send(event.dataTransfer.files[0]);
    };
    return (_jsxs("div", { className: "flex flex-col gap-2", "data-testid": `platform-asset-${asset.id}`, children: [_jsx("p", { className: "text-sm font-medium", children: asset.label }), _jsxs("div", { onDragOver: (event) => {
                    event.preventDefault();
                    if (!readOnly)
                        setDragging(true);
                }, onDragLeave: () => setDragging(false), onDrop: onDrop, className: cn("relative flex h-28 w-full items-center justify-center overflow-hidden rounded-lg border", surface, dragging && "border-primary"), children: [_jsx("input", { ref: input, type: "file", accept: ACCEPT, className: "hidden", "aria-label": `Enviar ${asset.label.toLowerCase()}`, onChange: (event) => send(event.target.files?.[0]) }), _jsx("img", { src: src, alt: asset.label, className: cn("max-h-full max-w-full object-contain p-4", darkened && "brightness-0") }), _jsx(AnimatePresence, { children: busy && (_jsxs(motion.span, { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, className: "absolute inset-0 flex items-center justify-center bg-black/50 text-white", children: [_jsx(Loader2, { className: "h-6 w-6 animate-spin", "aria-hidden": true }), _jsx("span", { className: "sr-only", children: "Salvando arquivo\u2026" })] })) })] }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [asset.description, " ", value.personalizado ? "Arquivo enviado." : darkened ? "Usando o logo principal escurecido." : "Usando o arquivo de fábrica."] }), !readOnly && (_jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsxs(Button, { type: "button", size: "sm", variant: "outline", onClick: () => input.current?.click(), disabled: busy, children: [_jsx(ImageUp, { className: "mr-1 h-4 w-4", "aria-hidden": true }), value.personalizado ? "Trocar" : "Enviar"] }), value.personalizado && (_jsx(Button, { type: "button", size: "sm", variant: "ghost", onClick: () => setConfirming(true), disabled: busy, children: "Restaurar padr\u00E3o" }))] })), _jsx(Confirm, { open: confirming, onOpenChange: setConfirming, title: `Restaurar ${asset.label.toLowerCase()}?`, description: "O arquivo enviado \u00E9 apagado e volta a valer o de f\u00E1brica, para todos, na hora.", confirmLabel: "Restaurar padr\u00E3o", onConfirm: () => void reset.mutateAsync().catch(() => undefined) })] }));
}
function Section({ title, description, delay, target, children }) {
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay }, ...target, children: _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: title }), _jsx(CardDescription, { children: description })] }), _jsx(CardContent, { children: children })] }) }));
}
/** Cor primária e arquivos de marca, cada um com os próprios botões (vale para todos na hora). */
export function ThemeSettingsCard({ readOnly = false, options }) {
    const query = useThemeSettings();
    const colorTarget = useTargetProps("tema.cor");
    const assetsTarget = useTargetProps("tema.arquivos");
    const modeTarget = useTargetProps("tema.modo");
    const modoPadrao = query.data?.modoPadrao;
    const body = (content, height) => (_jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { children: _jsx(Skeleton, { className: cn("w-full", height) }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar o tema", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsx(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 }, children: content(query.data) }, `ok-${query.data.version}`)) }));
    return (_jsxs(_Fragment, { children: [_jsx(Section, { title: "Cor da plataforma", description: options.colorDescription ?? "Uma cor só: as demais cores saem dela.", delay: 0.05, target: colorTarget, children: body((data) => _jsx(ThemeColorForm, { settings: data, readOnly: readOnly, options: options }, data.version), "h-64") }), modoPadrao && query.data && (_jsx(Section, { title: "Modo padr\u00E3o", description: "Como o app abre para quem ainda n\u00E3o escolheu Claro ou Escuro.", delay: 0.075, target: modeTarget, children: _jsx(ThemeDefaultModeForm, { settings: { ...query.data, modoPadrao }, readOnly: readOnly, options: options }, query.data.modoVersion ?? 0) })), _jsx(Section, { title: "Logos e \u00EDcones", description: "Arquivos da marca da plataforma. Sem envio, valem os de f\u00E1brica.", delay: 0.1, target: assetsTarget, children: body((data) => (_jsx("div", { className: "grid gap-5 sm:grid-cols-2", children: options.assets.map((asset) => (data.assets[asset.id] ? _jsx(ThemeAssetField, { asset: asset, value: data.assets[asset.id], options: options, readOnly: readOnly }, asset.id) : null)) })), "h-48") })] }));
}
/** Adaptador de cliente: os cards do Tema no editor padrão. */
export function temaClient(options) {
    return defineIntegrationClient({ id: TEMA_INTEGRATION_ID, cards: ({ readOnly }) => _jsx(ThemeSettingsCard, { readOnly: readOnly, options: options }) });
}
const MODE_LABEL = { light: "Claro", dark: "Escuro" };
function PreviewPane({ theme, mode, contrast }) {
    const n = (token) => theme.neutrals[token][mode];
    const brand = theme.brand[mode];
    return (_jsxs("div", { className: "overflow-hidden rounded-lg border", style: { background: n("elevation-surface"), borderColor: n("border"), color: n("text") }, children: [_jsxs("div", { className: "flex items-center justify-between border-b px-3 py-2 text-xs font-medium", style: { borderColor: n("border"), background: n("elevation-surface-sunken") }, children: [_jsx("span", { children: MODE_LABEL[mode] }), _jsxs("span", { style: { color: n("text-subtlest") }, children: ["Contraste ", contrast.toFixed(1).replace(".", ","), ":1"] })] }), _jsxs("div", { className: "space-y-3 p-3", children: [_jsxs("div", { className: "rounded-md border p-3", style: { background: n("elevation-surface-raised"), borderColor: n("border") }, children: [_jsx("p", { className: "text-sm font-semibold", children: "T\u00EDtulo do card" }), _jsxs("p", { className: "text-xs", style: { color: n("text-subtlest") }, children: ["Texto secund\u00E1rio e ", _jsx("span", { style: { color: brand.text }, children: "um link" }), "."] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx("span", { className: "rounded-md px-3 py-1.5 text-xs font-medium", style: { background: brand.bold, color: n("text-inverse") }, children: "Bot\u00E3o principal" }), _jsx("span", { className: "rounded-md border px-3 py-1.5 text-xs font-medium", style: { borderColor: n("border-bold"), color: n("text") }, children: "Secund\u00E1rio" }), _jsx("span", { className: "rounded-full px-2 py-0.5 text-[11px] font-medium", style: { background: brand.subtlest, color: brand.text }, children: "Selo" })] })] })] }));
}
/** Prévia da cor nos dois modos, com as cores derivadas de verdade (as mesmas do layout). */
export function ThemePreview({ primaria, defaultPrimary, hueShift }) {
    const theme = useMemo(() => deriveTheme(primaria, { defaultPrimary, hueShift }), [primaria, defaultPrimary, hueShift]);
    const contrast = themeContrast(theme);
    return (_jsxs("div", { role: "group", "aria-label": "Pr\u00E9via do tema", className: "grid gap-3 sm:grid-cols-2", children: [_jsx(PreviewPane, { theme: theme, mode: "light", contrast: contrast.light }), _jsx(PreviewPane, { theme: theme, mode: "dark", contrast: contrast.dark })] }));
}
const modeListeners = new Set();
const subscribeMode = (listener) => {
    modeListeners.add(listener);
    return () => {
        modeListeners.delete(listener);
    };
};
const readMode = () => resolveThemeMode(document.documentElement.dataset.themeMode);
/**
 * Modo da pessoa (Claro/Escuro): o servidor já aplicou o guardado no `<html>` (cookie); aqui só se lê e troca. A troca
 * vale na hora (atributos do `<html>`) e fica guardada neste navegador.
 */
export function useThemeMode(storageKey = THEME_MODE_STORAGE_KEY) {
    const mode = useSyncExternalStore(subscribeMode, readMode, () => DEFAULT_THEME_MODE);
    const setMode = useCallback((next) => {
        applyThemeMode(next);
        storeThemeMode(next, storageKey);
        modeListeners.forEach((listener) => listener());
    }, [storageKey]);
    const toggle = useCallback(() => setMode(readMode() === "dark" ? "light" : "dark"), [setMode]);
    return { mode, setMode, toggle };
}
/**
 * Aplica o modo padrão do app a quem ainda não escolheu neste navegador (monte uma vez no layout, com o padrão vindo
 * do servidor). Com `"system"`, acompanha a troca do sistema operacional até a pessoa escolher no `ThemeModeToggle`.
 * Reaplica quando o padrão muda (aviso em tempo real → layout recarregado), antes de pintar.
 */
export function ThemeModeDefaultSync({ defaultMode, storageKey = THEME_MODE_STORAGE_KEY }) {
    useLayoutEffect(() => {
        const media = typeof window.matchMedia === "function" ? window.matchMedia(SYSTEM_DARK_QUERY) : null;
        const apply = () => {
            const stored = readStoredThemeMode(storageKey);
            if (stored)
                return;
            const next = resolveInitialThemeMode(null, defaultMode, media?.matches);
            if (readMode() === next && document.documentElement.dataset.theme === next)
                return;
            applyThemeMode(next);
            modeListeners.forEach((listener) => listener());
        };
        apply();
        if (defaultMode !== "system" || !media)
            return;
        media.addEventListener("change", apply);
        return () => media.removeEventListener("change", apply);
    }, [defaultMode, storageKey]);
    return null;
}
/** Botão de ícone que alterna Claro/Escuro (sol/lua, com troca animada). */
export function ThemeModeToggle({ className, storageKey }) {
    const { mode, toggle } = useThemeMode(storageKey);
    const label = mode === "dark" ? "Usar o modo claro" : "Usar o modo escuro";
    return (_jsx(Button, { type: "button", variant: "ghost", size: "icon", onClick: toggle, "aria-label": label, title: label, className: cn("relative overflow-hidden", className), children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: _jsx(motion.span, { initial: { opacity: 0, rotate: -60, scale: 0.6 }, animate: { opacity: 1, rotate: 0, scale: 1 }, exit: { opacity: 0, rotate: 60, scale: 0.6 }, transition: { duration: 0.18 }, className: "flex", children: mode === "dark" ? _jsx(Moon, { className: "h-4 w-4", "aria-hidden": true }) : _jsx(Sun, { className: "h-4 w-4", "aria-hidden": true }) }, mode) }) }));
}
