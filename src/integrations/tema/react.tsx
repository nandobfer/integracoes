"use client"

import { useRef, useState, type ComponentType, type DragEvent, type KeyboardEvent, type ReactNode } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { AnimatePresence, motion } from "framer-motion"
import { ImageUp, Info, Loader2 } from "lucide-react"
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
import { Skeleton } from "../../react/ui/skeleton"
import { TEMA_INTEGRATION_ID, THEME_ASSET_MAX_BYTES, THEME_ASSET_TYPES, themeColorSchema, type ThemeAssetDto, type ThemeAssetInfo, type ThemeColorValues, type ThemeSettingsDto } from "./index"

/** Opções do app no editor do Tema: a cor de fábrica, a prévia e o ajuste de contraste dele e os arquivos de marca. */
export interface TemaClientOptions {
    defaultPrimary: string
    assets: readonly ThemeAssetInfo[]
    /** Texto de ajuda do campo da cor. */
    primaryHelper?: string
    /** Descrição do card da cor. */
    colorDescription?: string
    /** Prévia da cor ainda não salva (ex.: as telas do app com a cor). */
    preview?: ComponentType<{ primaria: string }>
    /** A cor é ajustada para leitura (contraste)? Mostra o aviso. */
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
    const adjusted = options.isAdjusted?.(preview) ?? false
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
                            <p className="text-muted-foreground">O destaque do tema Escuro ficou mais claro que a cor escolhida para o texto sobre ele ter contraste de 4,5:1.</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {Preview && <Preview primaria={preview} />}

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
                {/* eslint-disable-next-line @next/next/no-img-element -- arquivo da rota pública do app ou de fábrica */}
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
