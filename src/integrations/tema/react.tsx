"use client"

import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type DragEvent, type KeyboardEvent, type ReactNode } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { AnimatePresence, motion } from "framer-motion"
import { ImageUp, Info, Loader2, Moon, Sun } from "lucide-react"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { ApiResponse } from "../../core/api-types"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { ErrorState } from "../../react/feedback/ErrorState"
import { cn } from "../../react/lib/utils"
import { useTargetProps } from "../../react/provider"
import { apiErrorMessage, integrationsApi, unwrapApi } from "../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog"
import { Button } from "../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { Input } from "../../react/ui/input"
import { Label } from "../../react/ui/label"
import { OptionTabs, type OptionTabsOption } from "../../react/ui/option-tabs"
import { Skeleton } from "../../react/ui/skeleton"
import { deriveTheme, themeContrast, type DerivedTheme, type ThemeHueShift } from "./derive"
import {
    applyThemeMode,
    DEFAULT_THEME_MODE,
    readStoredThemeMode,
    resolveInitialThemeMode,
    resolveThemeMode,
    storeThemeMode,
    SYSTEM_DARK_QUERY,
    THEME_MODE_STORAGE_KEY,
    type ThemeMode,
    type ThemeModePreference,
} from "./mode"
import {
    TEMA_INTEGRATION_ID,
    THEME_ASSET_MAX_BYTES,
    THEME_ASSET_TYPES,
    themeColorSchema,
    type ThemeAssetDto,
    type ThemeAssetInfo,
    type ThemeColorValues,
    type ThemeDefaultModeValues,
    type ThemeSettingsDto,
} from "./index"

/** Opções do app no editor do Tema: a cor de fábrica, a prévia e o ajuste de contraste dele e os arquivos de marca. */
export interface TemaClientOptions {
    defaultPrimary: string
    assets: readonly ThemeAssetInfo[]
    /** Texto de ajuda do campo da cor. */
    primaryHelper?: string
    /** Descrição do card da cor. */
    colorDescription?: string
    /** Desvio de matiz dos neutros (o mesmo passado a `deriveTheme` no layout). */
    hueShift?: ThemeHueShift
    /** Prévia da cor ainda não salva. Padrão: `ThemePreview` (os dois modos com o tema derivado). */
    preview?: ComponentType<{ primaria: string }>
    /** A cor é ajustada para leitura (contraste)? Mostra o aviso. Padrão: `deriveTheme(...).adjusted`. */
    isAdjusted?(primaria: string): boolean
    /** Depois de salvar (ex.: recarregar o layout para já mostrar o tema novo). */
    onSaved?(): void
    /** Classe do fundo da amostra de um arquivo (padrão: escuro; versões para fundo claro sobre branco). */
    assetSurfaceClass?(asset: ThemeAssetInfo): string
}

export const themeKeys = { all: ["platform-theme"] as const, settings: () => ["platform-theme", "settings"] as const }
const BASE = "/integrations/tema"

export function useThemeSettings() {
    return useQuery({ queryKey: themeKeys.settings(), queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<ThemeSettingsDto>>(`${BASE}/settings`)).data) })
}

function useAfterSave(onSaved?: () => void) {
    const queryClient = useQueryClient()
    return {
        success: (message: string) => {
            toast.success(message)
            void queryClient.invalidateQueries({ queryKey: themeKeys.all })
            onSaved?.()
        },
        failure: (error: unknown, fallback: string) => {
            toast.error(apiErrorMessage(error, fallback))
            void queryClient.invalidateQueries({ queryKey: themeKeys.all })
        },
    }
}

function useSaveThemeColor(onSaved?: () => void) {
    const after = useAfterSave(onSaved)
    return useMutation({
        mutationFn: async (input: ThemeColorValues) => unwrapApi((await integrationsApi().patch<ApiResponse<{ primaria: string | null; version: number }>>(`${BASE}/settings`, input)).data),
        onSuccess: () => after.success("Cor da plataforma atualizada"),
        onError: (error) => after.failure(error, "Não foi possível salvar a cor"),
    })
}

function useSaveThemeDefaultMode(onSaved?: () => void) {
    const after = useAfterSave(onSaved)
    return useMutation({
        mutationFn: async (input: ThemeDefaultModeValues) =>
            unwrapApi((await integrationsApi().patch<ApiResponse<{ modoPadrao: ThemeModePreference; modoVersion: number }>>(`${BASE}/mode`, input)).data),
        onSuccess: () => after.success("Modo padrão atualizado"),
        onError: (error) => after.failure(error, "Não foi possível salvar o modo padrão"),
    })
}

function useThemeAsset(asset: string, onSaved?: () => void) {
    const after = useAfterSave(onSaved)
    const upload = useMutation({
        mutationFn: async (file: File) => {
            const form = new FormData()
            form.append("file", file)
            return unwrapApi((await integrationsApi().post<ApiResponse<ThemeSettingsDto>>(`${BASE}/assets/${asset}`, form)).data)
        },
        onSuccess: () => after.success("Arquivo de marca atualizado"),
        onError: (error) => after.failure(error, "Não foi possível enviar o arquivo"),
    })
    const reset = useMutation({
        mutationFn: async () => unwrapApi((await integrationsApi().delete<ApiResponse<ThemeSettingsDto>>(`${BASE}/assets/${asset}`)).data),
        onSuccess: () => after.success("Arquivo de fábrica restaurado"),
        onError: (error) => after.failure(error, "Não foi possível restaurar o arquivo"),
    })
    return { upload, reset }
}

function Confirm({ open, onOpenChange, title, description, confirmLabel, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; onConfirm: () => void }) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

const formSchema = z.object({ primaria: themeColorSchema.shape.primaria.unwrap() })
type FormValues = { primaria: string }
const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value.trim())
const noticeMotion = { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 }, transition: { duration: 0.18 } }

/**
 * Cor primária: seletor + hexadecimal, a prévia com a cor ainda não salva, "Voltar ao padrão", "Desfazer" e "Salvar"
 * (com confirmação: vale para todos na hora). A cor de fábrica é salva como `null`. Sem `<form>`: o card fica dentro
 * do formulário da integração.
 */
export function ThemeColorForm({ settings, readOnly, options }: { settings: ThemeSettingsDto; readOnly: boolean; options: TemaClientOptions }) {
    const fallback = options.defaultPrimary
    const saved = settings.primaria ?? fallback
    const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { primaria: saved }, mode: "onChange" })
    const save = useSaveThemeColor(options.onSaved)
    const [confirming, setConfirming] = useState(false)
    const value = useWatch({ control: form.control, name: "primaria" })
    const preview = isHex(value) ? value.toUpperCase() : saved
    const dirty = value.trim().toUpperCase() !== saved
    const adjusted = options.isAdjusted ? options.isAdjusted(preview) : deriveTheme(preview, { defaultPrimary: fallback, hueShift: options.hueShift }).adjusted
    const changed = { shouldDirty: true, shouldValidate: true } as const
    const error = form.formState.errors.primaria?.message
    const Preview = options.preview

    const requestSave = form.handleSubmit(() => setConfirming(true))
    const onHexKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== "Enter") return
        event.preventDefault()
        if (!readOnly && dirty && !error) void requestSave()
    }
    const persist = () => void save.mutateAsync({ primaria: preview === fallback ? null : preview, version: settings.version }).catch(() => undefined)

    return (
        <div role="group" aria-label="Cor da plataforma" className="flex flex-col gap-5">
            <fieldset disabled={readOnly || save.isPending} className="flex flex-col gap-2">
                <Label htmlFor="tema-primaria">Cor primária</Label>
                <div className="flex items-start gap-2">
                    <input
                        type="color"
                        aria-label="Escolher a cor primária"
                        value={preview.toLowerCase()}
                        onChange={(event) => form.setValue("primaria", event.target.value.toUpperCase(), changed)}
                        className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-transparent"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                        <Input id="tema-primaria" aria-invalid={Boolean(error) || undefined} {...form.register("primaria")} onKeyDown={onHexKeyDown} />
                        {error ? <p className="text-xs text-destructive">{error}</p> : <p className="text-xs text-muted-foreground">{options.primaryHelper ?? `De fábrica: ${fallback}.`}</p>}
                    </div>
                </div>
            </fieldset>

            <AnimatePresence initial={false}>
                {adjusted && (
                    <motion.div key="ajustada" {...noticeMotion} role="status" className="flex gap-3 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                        <div>
                            <p className="font-medium">Cor ajustada para leitura</p>
                            <p className="text-muted-foreground">O destaque do modo Escuro ficou mais claro que a cor escolhida para o texto sobre ele ter contraste de 4,5:1.</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {Preview ? <Preview primaria={preview} /> : <ThemePreview primaria={preview} defaultPrimary={fallback} hueShift={options.hueShift} />}

            {!readOnly && (
                <div className="flex flex-wrap justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => form.setValue("primaria", fallback, changed)} disabled={preview === fallback || save.isPending}>
                        Voltar ao padrão
                    </Button>
                    <Button type="button" variant="outline" onClick={() => form.reset({ primaria: saved })} disabled={!dirty || save.isPending}>
                        Desfazer
                    </Button>
                    <Button type="button" disabled={!dirty || Boolean(error) || save.isPending} onClick={() => void requestSave()}>
                        {save.isPending ? "Salvando…" : "Salvar"}
                    </Button>
                </div>
            )}

            <Confirm
                open={confirming}
                onOpenChange={setConfirming}
                title="Aplicar a nova cor?"
                description="A cor vale na hora para todos. As telas abertas se atualizam sozinhas."
                confirmLabel="Aplicar cor"
                onConfirm={persist}
            />
        </div>
    )
}

export const THEME_DEFAULT_MODE_OPTIONS: readonly OptionTabsOption<ThemeModePreference>[] = [
    { value: "light", label: "Claro" },
    { value: "dark", label: "Escuro" },
    { value: "system", label: "Padrão do sistema" },
]

/** Modo padrão do app: Claro, Escuro ou o do sistema, com "Desfazer" e "Salvar" (confirmado; vale na hora). */
export function ThemeDefaultModeForm({ settings, readOnly, options }: { settings: ThemeSettingsDto & { modoPadrao: ThemeModePreference }; readOnly: boolean; options: TemaClientOptions }) {
    const saved = settings.modoPadrao
    const [value, setValue] = useState<ThemeModePreference>(saved)
    const [confirming, setConfirming] = useState(false)
    const save = useSaveThemeDefaultMode(options.onSaved)
    const dirty = value !== saved
    const persist = () => void save.mutateAsync({ modoPadrao: value, version: settings.modoVersion ?? 0 }).catch(() => undefined)

    return (
        <div role="group" aria-label="Modo padrão" className="flex flex-col gap-3">
            <OptionTabs options={THEME_DEFAULT_MODE_OPTIONS} value={value} onChange={setValue} aria-label="Modo padrão do app" disabled={readOnly || save.isPending} size="md" />
            <p className="text-xs text-muted-foreground">
                {value === "system" ? "Acompanha o claro ou escuro do sistema operacional de cada pessoa. " : ""}
                Quem já escolheu Claro ou Escuro no próprio navegador continua no modo escolhido.
            </p>
            {!readOnly && (
                <div className="flex flex-wrap justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setValue(saved)} disabled={!dirty || save.isPending}>
                        Desfazer
                    </Button>
                    <Button type="button" disabled={!dirty || save.isPending} onClick={() => setConfirming(true)}>
                        {save.isPending ? "Salvando…" : "Salvar"}
                    </Button>
                </div>
            )}
            <Confirm
                open={confirming}
                onOpenChange={setConfirming}
                title="Aplicar o novo modo padrão?"
                description="Vale na hora para quem ainda não escolheu Claro ou Escuro no próprio navegador; as telas abertas se atualizam sozinhas. Quem já escolheu continua no modo escolhido."
                confirmLabel="Aplicar modo"
                onConfirm={persist}
            />
        </div>
    )
}

const ACCEPT = Object.keys(THEME_ASSET_TYPES).join(",")

/** Um arquivo de marca: a imagem atual (enviada ou de fábrica), arrastar/escolher para trocar e "Restaurar padrão". */
export function ThemeAssetField({ asset, value, options, readOnly }: { asset: ThemeAssetInfo; value: ThemeAssetDto; options: TemaClientOptions; readOnly: boolean }) {
    const { upload, reset } = useThemeAsset(asset.id, options.onSaved)
    const [confirming, setConfirming] = useState(false)
    const [dragging, setDragging] = useState(false)
    const input = useRef<HTMLInputElement>(null)
    const busy = upload.isPending || reset.isPending
    const fallback = options.assets.find((item) => item.id === (asset.lightOf ?? asset.id))?.fallback ?? asset.fallback
    const src = value.url ?? fallback
    const darkened = value.url === null
    const surface = options.assetSurfaceClass?.(asset) ?? (asset.lightOf ? "bg-white" : "bg-zinc-900")

    const send = (file: File | undefined) => {
        if (!file) return
        if (!THEME_ASSET_TYPES[file.type] || file.size > THEME_ASSET_MAX_BYTES) return void toast.error("Envie uma imagem PNG, JPG, SVG ou WEBP de até 1 MB")
        upload.mutate(file)
    }
    const onDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        setDragging(false)
        if (!readOnly && !busy) send(event.dataTransfer.files[0])
    }

    return (
        <div className="flex flex-col gap-2" data-testid={`platform-asset-${asset.id}`}>
            <p className="text-sm font-medium">{asset.label}</p>
            <div
                onDragOver={(event) => {
                    event.preventDefault()
                    if (!readOnly) setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn("relative flex h-28 w-full items-center justify-center overflow-hidden rounded-lg border", surface, dragging && "border-primary")}
            >
                <input ref={input} type="file" accept={ACCEPT} className="hidden" aria-label={`Enviar ${asset.label.toLowerCase()}`} onChange={(event) => send(event.target.files?.[0])} />
                <img src={src} alt={asset.label} className={cn("max-h-full max-w-full object-contain p-4", darkened && "brightness-0")} />
                <AnimatePresence>
                    {busy && (
                        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                            <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
                            <span className="sr-only">Salvando arquivo…</span>
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>
            <p className="text-xs text-muted-foreground">
                {asset.description} {value.personalizado ? "Arquivo enviado." : darkened ? "Usando o logo principal escurecido." : "Usando o arquivo de fábrica."}
            </p>
            {!readOnly && (
                <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
                        <ImageUp className="mr-1 h-4 w-4" aria-hidden />
                        {value.personalizado ? "Trocar" : "Enviar"}
                    </Button>
                    {value.personalizado && (
                        <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(true)} disabled={busy}>
                            Restaurar padrão
                        </Button>
                    )}
                </div>
            )}
            <Confirm
                open={confirming}
                onOpenChange={setConfirming}
                title={`Restaurar ${asset.label.toLowerCase()}?`}
                description="O arquivo enviado é apagado e volta a valer o de fábrica, para todos, na hora."
                confirmLabel="Restaurar padrão"
                onConfirm={() => void reset.mutateAsync().catch(() => undefined)}
            />
        </div>
    )
}

function Section({ title, description, delay, target, children }: { title: string; description: string; delay: number; target: Record<string, string | undefined>; children: ReactNode }) {
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay }} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </motion.div>
    )
}

/** Cor primária e arquivos de marca, cada um com os próprios botões (vale para todos na hora). */
export function ThemeSettingsCard({ readOnly = false, options }: { readOnly?: boolean; options: TemaClientOptions }) {
    const query = useThemeSettings()
    const colorTarget = useTargetProps("tema.cor")
    const assetsTarget = useTargetProps("tema.arquivos")
    const modeTarget = useTargetProps("tema.modo")
    const modoPadrao = query.data?.modoPadrao
    const body = (content: (data: ThemeSettingsDto) => ReactNode, height: string) => (
        <AnimatePresence mode="wait" initial={false}>
            {query.isLoading ? (
                <motion.div key="loading">
                    <Skeleton className={cn("w-full", height)} />
                </motion.div>
            ) : query.isError || !query.data ? (
                <motion.div key="error">
                    <ErrorState title="Não foi possível carregar o tema" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                </motion.div>
            ) : (
                <motion.div key={`ok-${query.data.version}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
                    {content(query.data)}
                </motion.div>
            )}
        </AnimatePresence>
    )
    return (
        <>
            <Section title="Cor da plataforma" description={options.colorDescription ?? "Uma cor só: as demais cores saem dela."} delay={0.05} target={colorTarget}>
                {body((data) => <ThemeColorForm key={data.version} settings={data} readOnly={readOnly} options={options} />, "h-64")}
            </Section>
            {modoPadrao && query.data && (
                <Section title="Modo padrão" description="Como o app abre para quem ainda não escolheu Claro ou Escuro." delay={0.075} target={modeTarget}>
                    <ThemeDefaultModeForm key={query.data.modoVersion ?? 0} settings={{ ...query.data, modoPadrao }} readOnly={readOnly} options={options} />
                </Section>
            )}
            <Section title="Logos e ícones" description="Arquivos da marca da plataforma. Sem envio, valem os de fábrica." delay={0.1} target={assetsTarget}>
                {body(
                    (data) => (
                        <div className="grid gap-5 sm:grid-cols-2">
                            {options.assets.map((asset) => (data.assets[asset.id] ? <ThemeAssetField key={asset.id} asset={asset} value={data.assets[asset.id]!} options={options} readOnly={readOnly} /> : null))}
                        </div>
                    ),
                    "h-48",
                )}
            </Section>
        </>
    )
}

/** Adaptador de cliente: os cards do Tema no editor padrão. */
export function temaClient(options: TemaClientOptions): IntegrationClientAdapter {
    return defineIntegrationClient({ id: TEMA_INTEGRATION_ID, cards: ({ readOnly }: IntegrationEditorFormProps) => <ThemeSettingsCard readOnly={readOnly} options={options} /> })
}

const MODE_LABEL: Record<ThemeMode, string> = { light: "Claro", dark: "Escuro" }

function PreviewPane({ theme, mode, contrast }: { theme: DerivedTheme; mode: ThemeMode; contrast: number }) {
    const n = (token: keyof DerivedTheme["neutrals"]) => theme.neutrals[token][mode]
    const brand = theme.brand[mode]
    return (
        <div className="overflow-hidden rounded-lg border" style={{ background: n("elevation-surface"), borderColor: n("border"), color: n("text") }}>
            <div className="flex items-center justify-between border-b px-3 py-2 text-xs font-medium" style={{ borderColor: n("border"), background: n("elevation-surface-sunken") }}>
                <span>{MODE_LABEL[mode]}</span>
                <span style={{ color: n("text-subtlest") }}>Contraste {contrast.toFixed(1).replace(".", ",")}:1</span>
            </div>
            <div className="space-y-3 p-3">
                <div className="rounded-md border p-3" style={{ background: n("elevation-surface-raised"), borderColor: n("border") }}>
                    <p className="text-sm font-semibold">Título do card</p>
                    <p className="text-xs" style={{ color: n("text-subtlest") }}>
                        Texto secundário e <span style={{ color: brand.text }}>um link</span>.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md px-3 py-1.5 text-xs font-medium" style={{ background: brand.bold, color: n("text-inverse") }}>
                        Botão principal
                    </span>
                    <span className="rounded-md border px-3 py-1.5 text-xs font-medium" style={{ borderColor: n("border-bold"), color: n("text") }}>
                        Secundário
                    </span>
                    <span className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: brand.subtlest, color: brand.text }}>
                        Selo
                    </span>
                </div>
            </div>
        </div>
    )
}

/** Prévia da cor nos dois modos, com as cores derivadas de verdade (as mesmas do layout). */
export function ThemePreview({ primaria, defaultPrimary, hueShift }: { primaria: string; defaultPrimary: string; hueShift?: ThemeHueShift }) {
    const theme = useMemo(() => deriveTheme(primaria, { defaultPrimary, hueShift }), [primaria, defaultPrimary, hueShift])
    const contrast = themeContrast(theme)
    return (
        <div role="group" aria-label="Prévia do tema" className="grid gap-3 sm:grid-cols-2">
            <PreviewPane theme={theme} mode="light" contrast={contrast.light} />
            <PreviewPane theme={theme} mode="dark" contrast={contrast.dark} />
        </div>
    )
}

const modeListeners = new Set<() => void>()
const subscribeMode = (listener: () => void) => {
    modeListeners.add(listener)
    return () => {
        modeListeners.delete(listener)
    }
}
const readMode = (): ThemeMode => resolveThemeMode(document.documentElement.dataset.themeMode)

/**
 * Modo da pessoa (Claro/Escuro): o servidor já aplicou o guardado no `<html>` (cookie); aqui só se lê e troca. A troca
 * vale na hora (atributos do `<html>`) e fica guardada neste navegador.
 */
export function useThemeMode(storageKey = THEME_MODE_STORAGE_KEY) {
    const mode = useSyncExternalStore(subscribeMode, readMode, () => DEFAULT_THEME_MODE)
    const setMode = useCallback(
        (next: ThemeMode) => {
            applyThemeMode(next)
            storeThemeMode(next, storageKey)
            modeListeners.forEach((listener) => listener())
        },
        [storageKey],
    )
    const toggle = useCallback(() => setMode(readMode() === "dark" ? "light" : "dark"), [setMode])
    return { mode, setMode, toggle }
}

/**
 * Aplica o modo padrão do app a quem ainda não escolheu neste navegador (monte uma vez no layout, com o padrão vindo
 * do servidor). Com `"system"`, acompanha a troca do sistema operacional até a pessoa escolher no `ThemeModeToggle`.
 * Reaplica quando o padrão muda (aviso em tempo real → layout recarregado), antes de pintar.
 */
export function ThemeModeDefaultSync({ defaultMode, storageKey = THEME_MODE_STORAGE_KEY }: { defaultMode: ThemeModePreference; storageKey?: string }) {
    useLayoutEffect(() => {
        const media = typeof window.matchMedia === "function" ? window.matchMedia(SYSTEM_DARK_QUERY) : null
        const apply = () => {
            const stored = readStoredThemeMode(storageKey)
            if (stored) return
            const next = resolveInitialThemeMode(null, defaultMode, media?.matches)
            if (readMode() === next && document.documentElement.dataset.theme === next) return
            applyThemeMode(next)
            modeListeners.forEach((listener) => listener())
        }
        apply()
        if (defaultMode !== "system" || !media) return
        media.addEventListener("change", apply)
        return () => media.removeEventListener("change", apply)
    }, [defaultMode, storageKey])
    return null
}

/** Botão de ícone que alterna Claro/Escuro (sol/lua, com troca animada). */
export function ThemeModeToggle({ className, storageKey }: { className?: string; storageKey?: string }) {
    const { mode, toggle } = useThemeMode(storageKey)
    const label = mode === "dark" ? "Usar o modo claro" : "Usar o modo escuro"
    return (
        <Button type="button" variant="ghost" size="icon" onClick={toggle} aria-label={label} title={label} className={cn("relative overflow-hidden", className)}>
            <AnimatePresence mode="wait" initial={false}>
                <motion.span key={mode} initial={{ opacity: 0, rotate: -60, scale: 0.6 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 60, scale: 0.6 }} transition={{ duration: 0.18 }} className="flex">
                    {mode === "dark" ? <Moon className="h-4 w-4" aria-hidden /> : <Sun className="h-4 w-4" aria-hidden />}
                </motion.span>
            </AnimatePresence>
        </Button>
    )
}
