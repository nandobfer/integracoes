"use client"

import { useId, type ReactNode } from "react"
import { AlertTriangle, Check, CloudOff, Loader2, Maximize2, Minimize2, Redo2, Send, Undo2, ZoomIn, ZoomOut } from "lucide-react"
import { Button } from "../../../../react/ui/button"
import { Label } from "../../../../react/ui/label"
import { OptionTabs } from "../../../../react/ui/option-tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../react/ui/select"
import { Switch } from "../../../../react/ui/switch"
import { useLandingEditor } from "./controller"
import { LANDING_ZOOM_LEVELS, type LandingZoom } from "./PreviewFrame"

/**
 * Barra do editor: desfazer/refazer, Desktop/Celular, zoom, "Mostrar editáveis", "Animações" (ligar ou pausar o
 * movimento da página na prévia), salvamento, presença e publicação.
 */

const ZOOM_OPTIONS: { value: string; label: string }[] = [{ value: "ajustar", label: "Ajustar à largura" }, ...LANDING_ZOOM_LEVELS.map((level) => ({ value: String(level), label: `${Math.round(level * 100)}%` }))]

export function stepZoom(zoom: LandingZoom, scale: number, direction: 1 | -1): LandingZoom {
    const current = zoom === "ajustar" ? scale : zoom
    if (direction > 0) return LANDING_ZOOM_LEVELS.find((level) => level > current + 0.001) ?? LANDING_ZOOM_LEVELS[LANDING_ZOOM_LEVELS.length - 1]
    return [...LANDING_ZOOM_LEVELS].reverse().find((level) => level < current - 0.001) ?? LANDING_ZOOM_LEVELS[0]
}

export function SaveIndicator() {
    const editor = useLandingEditor()
    if (!editor.canEdit) return null
    if (editor.saveStatus === "erro")
        return (
            <Button type="button" size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={editor.retrySave}>
                <CloudOff aria-hidden />
                Erro ao salvar — tentar novamente
            </Button>
        )
    const saving = editor.saveStatus === "salvando" || editor.saveStatus === "pendente"
    return (
        <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" data-testid="landing-save-status">
            {saving ? <Loader2 aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" /> : <Check aria-hidden className="size-3.5" />}
            {saving ? "Salvando…" : "Salvo"}
        </span>
    )
}

export function Toolbar({ scale, fullscreen, onFullscreen, onPublish, onDiscard, presence }: { scale: number; fullscreen: boolean; onFullscreen(): void; onPublish(): void; onDiscard(): void; presence?: ReactNode }) {
    const editor = useLandingEditor()
    const editablesId = useId()
    const animationsId = useId()
    const publishInfoId = useId()
    const canPublish = editor.abilities.publicar
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2" role="toolbar" aria-label="Editor da página de apresentação">
            {editor.canEdit && (
                <div className="flex items-center gap-1">
                    <Button type="button" size="icon" variant="ghost" aria-label="Desfazer (Ctrl+Z)" title="Desfazer (Ctrl+Z)" disabled={!editor.canUndo} onClick={editor.undo}>
                        <Undo2 aria-hidden />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" aria-label="Refazer (Ctrl+Shift+Z)" title="Refazer (Ctrl+Shift+Z)" disabled={!editor.canRedo} onClick={editor.redo}>
                        <Redo2 aria-hidden />
                    </Button>
                </div>
            )}
            <OptionTabs
                options={[
                    { value: "desktop" as const, label: "Desktop" },
                    { value: "celular" as const, label: "Celular" },
                ]}
                value={editor.device}
                onChange={editor.setDevice}
                aria-label="Largura da prévia"
                size="xs"
            />
            <div className="flex items-center gap-1">
                <Button type="button" size="icon" variant="ghost" aria-label="Zoom −" title="Zoom −" disabled={editor.zoom !== "ajustar" && editor.zoom <= LANDING_ZOOM_LEVELS[0]} onClick={() => editor.setZoom(stepZoom(editor.zoom, scale, -1))}>
                    <ZoomOut aria-hidden />
                </Button>
                <Select value={String(editor.zoom)} onValueChange={(value) => editor.setZoom(value === "ajustar" ? "ajustar" : (Number(value) as LandingZoom))}>
                    <SelectTrigger className="h-8 w-56" aria-label="Nível de zoom">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {ZOOM_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.value === "ajustar" ? `${option.label} (${Math.round(scale * 100)}%)` : option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Button type="button" size="icon" variant="ghost" aria-label="Zoom +" title="Zoom +" disabled={editor.zoom !== "ajustar" && editor.zoom >= LANDING_ZOOM_LEVELS[LANDING_ZOOM_LEVELS.length - 1]} onClick={() => editor.setZoom(stepZoom(editor.zoom, scale, 1))}>
                    <ZoomIn aria-hidden />
                </Button>
            </div>
            {editor.canEdit && (
                <div className="flex items-center gap-2">
                    <Switch id={editablesId} checked={editor.showEditables} onCheckedChange={editor.setShowEditables} />
                    <Label htmlFor={editablesId} className="text-sm">
                        Mostrar editáveis
                    </Label>
                </div>
            )}
            <div className="flex items-center gap-2">
                <Switch id={animationsId} checked={editor.animations} onCheckedChange={editor.setAnimations} />
                <Label htmlFor={animationsId} className="text-sm">
                    Animações
                </Label>
            </div>
            <SaveIndicator />
            {editor.cssFailed && (
                <span className="inline-flex items-center gap-1 text-xs text-warning" role="status">
                    <AlertTriangle aria-hidden className="size-3.5" />
                    Estilo do rascunho desatualizado
                </span>
            )}
            {!editor.canEdit && <span className="text-xs text-muted-foreground">Somente leitura: prévia da versão vigente.</span>}
            <div className="ml-auto flex flex-wrap items-center gap-2">
                {presence}
                <Button type="button" size="icon" variant="ghost" aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"} title={fullscreen ? "Sair da tela cheia" : "Tela cheia"} onClick={onFullscreen}>
                    {fullscreen ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
                </Button>
                {editor.canEdit && (
                    <>
                        {canPublish && (
                            <Button type="button" size="sm" variant="outline" onClick={onDiscard}>
                                <Undo2 aria-hidden />
                                Descartar o rascunho
                            </Button>
                        )}
                        <div className="flex flex-col items-end">
                            <Button type="button" size="sm" disabled={!canPublish} aria-describedby={canPublish ? undefined : publishInfoId} onClick={onPublish}>
                                <Send aria-hidden />
                                Publicar nova versão
                            </Button>
                            {!canPublish && (
                                <span id={publishInfoId} className="text-xs text-muted-foreground">
                                    Você edita o rascunho, mas não tem permissão para publicar.
                                </span>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
