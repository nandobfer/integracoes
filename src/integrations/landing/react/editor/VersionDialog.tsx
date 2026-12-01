"use client"

import { useState } from "react"
import { ArchiveRestore } from "lucide-react"
import { apiErrorMessage } from "../../../../react/runtime"
import { Button } from "../../../../react/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../react/ui/dialog"
import { OptionTabs } from "../../../../react/ui/option-tabs"
import { Skeleton } from "../../../../react/ui/skeleton"
import type { LandingDevice } from "../../document/tokens"
import { LandingDocumentView, LandingEditorBridgeContext } from "../../render"
import { useLandingVersionDocument } from "./api"
import { useLandingEditor } from "./controller"
import { PreviewFrame } from "./PreviewFrame"
import { useLandingCss } from "./useLandingCss"

/** "Ver" do histórico: a versão publicada na prévia (somente leitura), com "Restaurar no rascunho" para quem edita. */
export function VersionDialog({ versao, onClose, onRestore, restoring }: { versao: number | null; onClose(): void; onRestore?: (versao: number) => void; restoring: number | null }) {
    const editor = useLandingEditor()
    const query = useLandingVersionDocument(versao)
    const [device, setDevice] = useState<LandingDevice>("desktop")
    const data = query.data
    const options = editor.options
    const { css } = useLandingCss(data?.conteudo, editor.model)
    return (
        <Dialog open={versao !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="flex h-[85vh] max-w-6xl flex-col gap-3">
                <DialogHeader>
                    <DialogTitle>{`Versão ${versao ?? ""}`}</DialogTitle>
                    <DialogDescription>{data ? `Publicada em ${new Date(data.publicadoEm).toLocaleString("pt-BR")}${data.publicadoPorNome ? ` por ${data.publicadoPorNome}` : ""}${data.notas ? ` · ${data.notas}` : ""}` : "Carregando…"}</DialogDescription>
                </DialogHeader>
                <div className="flex items-center justify-between gap-2">
                    <OptionTabs
                        options={[
                            { value: "desktop" as const, label: "Desktop" },
                            { value: "celular" as const, label: "Celular" },
                        ]}
                        value={device}
                        onChange={setDevice}
                        aria-label="Largura da prévia"
                        size="xs"
                    />
                    {onRestore && data && (
                        <Button type="button" disabled={restoring === data.versao} onClick={() => onRestore(data.versao)}>
                            <ArchiveRestore aria-hidden />
                            {restoring === data.versao ? "Restaurando…" : "Restaurar no rascunho"}
                        </Button>
                    )}
                </div>
                <div className="min-h-0 flex-1 overflow-hidden rounded-md border">
                    {query.isError ? (
                        <p role="alert" className="p-4 text-sm text-destructive">
                            {apiErrorMessage(query.error, "Não foi possível carregar a versão.")}
                        </p>
                    ) : data ? (
                        <PreviewFrame device={device} zoom="ajustar" css={css} bodyClassName={options.previewClassName} editableMode={false} label={`Prévia da versão ${data.versao}`}>
                            <LandingEditorBridgeContext.Provider value={null}>
                                <LandingDocumentView model={options.model} view={options.view} document={data.conteudo} context={editor.previewContext} />
                            </LandingEditorBridgeContext.Provider>
                        </PreviewFrame>
                    ) : (
                        <Skeleton className="h-full w-full" />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
