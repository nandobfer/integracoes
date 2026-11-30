"use client"

import { createContext, useContext, type ComponentType, type ReactNode } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { GuideContent, GuideSchemas } from "../index"

/** Campos de um passo do editor (título, texto, elementos, botões…), dentro do `FormProvider` do conteúdo do guia. */
export type GuideStepFieldsComponent = ComponentType<{ index: number; rota: string; handle: ReactNode; canRemove: boolean; onRemove: () => void }>
/** Guia somente leitura (passos, elementos e botões), com o que mais o app quiser (ex.: "Ver na tela"). */
export type GuideContentPreviewComponent = ComponentType<{ rota: string; content: GuideContent }>
/** Escolha de onde abrir a tela do guia (ex.: a empresa), antes da prévia. */
export type GuideOpenOnScreenDialog = ComponentType<{ open: boolean; rota: string; title: string; confirmLabel: string; onOpenChange: (open: boolean) => void; onConfirm: (scope: string | null) => void }>
/** Guarda de saída com alterações não salvas do app. */
export type GuideUnsavedGuard = ComponentType<{ dirty: boolean; onDiscard: () => void }>

export interface GuiasClientTexts {
    title?: string
    description?: string
    /** Confirmação de arquivar. */
    archiveDescription?: string
    /** Ajuda do campo "Título do guia". */
    titleHelper?: string
    /** Aviso de que o guia mudou enquanto a pessoa editava. */
    conflictDescription?: string
}

export interface GuiasClientOptions {
    /** Schemas do catálogo do app (`guideSchemasFor`), os mesmos da API. */
    schemas: GuideSchemas
    StepFields: GuideStepFieldsComponent
    ContentPreview: GuideContentPreviewComponent
    /** Prévia do rascunho na tela real; sem ela, o editor não mostra "Prévia". */
    preview?: { canOpen(rota: string): boolean; Dialog: GuideOpenOnScreenDialog; open(rota: string, scope: string | null, content: GuideContent): void }
    UnsavedGuard?: GuideUnsavedGuard
    /** Id de um passo novo (padrão: `crypto.randomUUID()`). */
    newStepId?(): string
    texts?: GuiasClientTexts
}

const GuiasOptionsContext = createContext<GuiasClientOptions | null>(null)

export function GuiasOptionsProvider({ options, children }: { options: GuiasClientOptions; children: ReactNode }) {
    return <GuiasOptionsContext.Provider value={options}>{children}</GuiasOptionsContext.Provider>
}

export function useGuiasOptions(): GuiasClientOptions {
    const options = useContext(GuiasOptionsContext)
    if (!options) throw new Error("@nandobfer/integracoes/guias: use os componentes dentro de guiasClient({ ... })")
    return options
}

export const formatGuideDateTime = (iso: string) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })

export const newStepId = (options: GuiasClientOptions) => options.newStepId?.() ?? (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `passo-${Date.now()}`)

/** Aviso em destaque (amarelo), com título e ações opcionais. */
export function Notice({ title, children, actions }: { title?: string; children?: ReactNode; actions?: ReactNode }) {
    return (
        <div role="status" className="rounded-md border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-sm">
            {title && <p className="font-medium">{title}</p>}
            {children && <div className="text-muted-foreground">{children}</div>}
            {actions && <div className="mt-1">{actions}</div>}
        </div>
    )
}
