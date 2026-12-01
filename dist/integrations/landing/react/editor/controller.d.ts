import { type ReactNode } from "react";
import type { LandingDocument, LandingKitModel } from "../../document/definition";
import { type LandingOp } from "../../document/ops";
import type { LandingDevice } from "../../document/tokens";
import { type LandingAbilities, type LandingEditorStateDto } from "../../editor-contract";
import type { LandingEditorBridge, LandingKitView } from "../../render";
import type { LandingZoom } from "./PreviewFrame";
import { type LandingSaveStatus } from "./sync";
import { type LandingCollaboration } from "./collaboration";
/**
 * Estado do editor da Landing Page: rascunho sincronizado (prévia otimista), seleção, edição no próprio lugar,
 * desfazer/refazer, modo, zoom, CSS do rascunho e os avisos de tempo real. Um provider por tela.
 */
export interface LandingEditorClientOptions<X = unknown> {
    model: LandingKitModel;
    view: LandingKitView<X>;
    /** Contexto da prévia (visitante sem sessão). */
    previewContext: X;
    /** Hook que devolve o contexto da prévia (ex.: logos do Tema lidos no layout); vence `previewContext`. */
    usePreviewContext?: () => X;
    /** Classes do `<body>` da prévia (variáveis das fontes do app). */
    previewClassName?: string;
}
export type LandingSelection = {
    kind: "block";
    id: string;
} | {
    kind: "section";
    id: string;
} | null;
export interface LandingEditing {
    blockId: string;
    field: string;
    original: string;
}
export type LandingPanelTab = "elemento" | "estilo" | "movimento" | "pagina" | "historico" | "ia";
export interface LandingApplyOptions {
    label: string;
    /** Agrupa digitação no mesmo campo (um passo no desfazer, um salvamento). */
    key?: string | null;
    /** Fim de uma edição: grava na hora e entra no histórico. */
    confirm?: boolean;
    /** Entra no desfazer (padrão: sim). */
    record?: boolean;
}
export interface LandingEditorController {
    options: LandingEditorClientOptions<unknown>;
    /** Contexto do app para os blocos da prévia. */
    previewContext: unknown;
    model: LandingKitModel;
    state: LandingEditorStateDto;
    abilities: LandingAbilities;
    canEdit: boolean;
    /** Documento exibido: o rascunho (otimista) ou, para quem só vê, o vigente. */
    doc: LandingDocument;
    revisao: number;
    saveStatus: LandingSaveStatus;
    saveError: string | null;
    retrySave(): void;
    css: string;
    invalidClasses: string[];
    /** O estilo do rascunho não pôde ser gerado (aviso discreto; a prévia segue com o último). */
    cssFailed: boolean;
    device: LandingDevice;
    setDevice(device: LandingDevice): void;
    zoom: LandingZoom;
    setZoom(zoom: LandingZoom): void;
    showEditables: boolean;
    setShowEditables(value: boolean): void;
    /** Animações da página na prévia (ligadas por padrão, como no ar); pausadas, tudo fica no lugar. */
    animations: boolean;
    setAnimations(value: boolean): void;
    /** Muda a cada vez que as animações são ligadas: a prévia remonta a página e as entradas tocam de novo. */
    animationsRun: number;
    /** "Tocar de novo": remonta só aquele bloco ou seção na prévia (a animação de entrada toca outra vez). */
    replay(id: string): void;
    selection: LandingSelection;
    select(selection: LandingSelection): void;
    editing: LandingEditing | null;
    startEditing(blockId: string, field: string): void;
    stopEditing(): void;
    panelTab: LandingPanelTab;
    setPanelTab(tab: LandingPanelTab): void;
    /** Aplica operações no rascunho (valida antes; registra no desfazer). */
    apply(ops: LandingOp[], options: LandingApplyOptions): boolean;
    /** Motivo pelo qual as operações seriam recusadas (`null` = valem). */
    check(ops: LandingOp[]): string | null;
    undo(): void;
    redo(): void;
    canUndo: boolean;
    canRedo: boolean;
    bridge: LandingEditorBridge | null;
    /** Travas, presença e cursores (edição simultânea). */
    collab: LandingCollaboration;
    /** Quem (outra sessão) está editando o bloco, ou `null`. */
    lockedBy(blockId: string): string | null;
    /** Troca o rascunho inteiro (restaurar/descartar). */
    resetDraft(draft: {
        documento: LandingDocument;
        revisao: number;
    }): void;
    hasUnsaved(): boolean;
}
export declare function useLandingEditor(): LandingEditorController;
export declare function LandingEditorProvider({ options, state, children }: {
    options: LandingEditorClientOptions<unknown>;
    state: LandingEditorStateDto;
    children: ReactNode;
}): import("react").JSX.Element;
