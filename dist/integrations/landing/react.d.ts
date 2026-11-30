import { type ComponentType, type Ref } from "react";
import { type FieldValues, type UseFormReturn } from "react-hook-form";
import type { ZodType } from "zod";
import { type IntegrationClientAdapter } from "../../react/adapter";
import type { LandingEditorClientOptions } from "./react/editor/controller";
import { type LandingOverviewDto, type LandingVersionDto, type LandingVersionSummary } from "./index";
export { LandingEditorScreen, LandingPreviewSkeleton } from "./react/editor/LandingEditor";
export { LandingEditorProvider, useLandingEditor, type LandingEditorClientOptions, type LandingEditorController, type LandingSelection } from "./react/editor/controller";
export { landingEditorApi, landingEditorKeys, useLandingEditorState } from "./react/editor/api";
export { LandingDraftSync, LANDING_SAVE_DELAY_MS, type LandingSaveStatus } from "./react/editor/sync";
export { PreviewFrame, previewScale, LANDING_DEVICE_WIDTH, LANDING_ZOOM_LEVELS, type LandingZoom } from "./react/editor/PreviewFrame";
export * from "./react/editor/commands";
/**
 * Telas da Landing Page: card da vigente (rascunho da próxima versão ou, sem permissão de publicar, a prévia), histórico
 * com "Ver" e "Restaurar", modal da versão e a confirmação de publicar. O app injeta os campos do conteúdo (`Fields`), a
 * prévia (`Preview`), o schema da publicação e o conteúdo de fábrica.
 */
/** Campos do conteúdo (abas, listas…) dentro do rascunho; `form` é o do rascunho (`{ conteudo, notas }`). */
export type LandingFieldsComponent<V extends FieldValues = FieldValues> = ComponentType<{
    form: UseFormReturn<V>;
    disabled: boolean;
}>;
/** Prévia de um conteúdo (somente leitura). */
export type LandingPreviewComponent = ComponentType<{
    content: unknown;
}>;
/** Guarda de saída com alterações não salvas do app (aviso ao trocar de tela). */
export type LandingUnsavedGuard = ComponentType<{
    dirty: boolean;
    onDiscard: () => void;
}>;
export interface LandingClientOptions<V extends FieldValues = FieldValues> {
    /** Schema da publicação (`landingPublishSchemaFor(schemaDoConteudo)`), o mesmo da API. */
    publishSchema: ZodType;
    /** Schema do conteúdo, para comparar com a vigente (padrão: o `conteudo` do `publishSchema`). */
    contentSchema?: ZodType;
    defaultContent: unknown;
    Fields: LandingFieldsComponent<V>;
    Preview: LandingPreviewComponent;
    UnsavedGuard?: LandingUnsavedGuard;
}
export declare const landingKeys: {
    all: readonly ["landing"];
    overview: () => readonly ["landing", "overview"];
    version: (versao: number) => readonly ["landing", "version", number];
};
export declare const formatLandingDateTime: (iso: string) => string;
export declare function useLandingOverview(enabled?: boolean): import("@tanstack/react-query").UseQueryResult<LandingOverviewDto<unknown>, Error>;
export declare function useLandingVersion(versao: number | null): import("@tanstack/react-query").UseQueryResult<LandingVersionDto<unknown>, Error>;
/** Conteúdo de uma versão sob demanda (o "Restaurar" do histórico), pelo mesmo cache do "Ver". */
export declare function useFetchLandingVersion(): (versao: number) => Promise<LandingVersionDto<unknown>>;
export declare function usePublishLanding(): import("@tanstack/react-query").UseMutationResult<{
    versao: number;
}, Error, {
    conteudo: unknown;
    notas: string;
}, unknown>;
/** Nova versão publicada por outra pessoa: o card recarrega a vigente e o histórico. */
export declare function useLandingRealtime(enabled?: boolean): void;
/** Pedido do histórico: carregar uma versão no rascunho (com confirmação se houver alteração não publicada). */
export interface LandingEditorHandle {
    restore: (version: LandingVersionDto) => void;
}
/**
 * Rascunho da próxima versão, a partir da vigente (ou do conteúdo de fábrica). "Voltar para a vigente" descarta o
 * rascunho; restaurar uma versão do histórico a carrega no rascunho, para publicar como versão nova. Nada do histórico
 * se perde. Conteúdo igual ao da vigente não é publicado. Sem `<form>`: o card fica dentro do formulário da integração.
 */
export declare function LandingDraftEditor({ vigente, options, handleRef }: {
    vigente: LandingVersionDto | null;
    options: LandingClientOptions;
    handleRef?: Ref<LandingEditorHandle>;
}): import("react").JSX.Element;
/** Versões publicadas (da mais nova para a mais antiga), cada uma com "Ver" e, para quem publica, "Restaurar". */
export declare function LandingHistoryList({ historico, vigente, onView, onRestore, restoring }: {
    historico: LandingVersionSummary[];
    vigente: number | null;
    onView: (versao: number) => void;
    onRestore?: (versao: number) => void;
    restoring: number | null;
}): import("react").JSX.Element;
/** Conteúdo de uma versão publicada (o "Ver" do histórico), com "Restaurar no rascunho" para quem publica. */
export declare function LandingVersionModal({ versao, onClose, onRestore, Preview }: {
    versao: number | null;
    onClose: () => void;
    onRestore?: (version: LandingVersionDto) => void;
    Preview: LandingPreviewComponent;
}): import("react").JSX.Element;
/**
 * Página de apresentação versionada: cada publicação é uma versão imutável; qualquer versão pode ser vista e restaurada
 * no rascunho para virar a versão seguinte. Sem permissão de publicar (`readOnly`), só a prévia da vigente.
 */
export declare function LandingCard({ readOnly, options }: {
    readOnly?: boolean;
    options: LandingClientOptions;
}): import("react").JSX.Element;
/** Editor por blocos: a prévia editável no lugar do formulário (kit do app). */
export interface LandingEditorModeOptions<X = unknown> {
    editor: LandingEditorClientOptions<X>;
}
/**
 * Adaptador de cliente: os cards da Landing Page no editor padrão. Com `editor`, a tela inteira é a prévia editável
 * (as capacidades vêm do servidor); sem ele, o rascunho em formulário de sempre.
 */
export declare function landingClient<V extends FieldValues = FieldValues, X = unknown>(options: LandingClientOptions<V> | LandingEditorModeOptions<X>): IntegrationClientAdapter;
export { landingAiAgentTabs } from "./react/agents";
