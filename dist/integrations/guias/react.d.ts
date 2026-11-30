import { type IntegrationClientAdapter } from "../../react/adapter";
import { type GuiasClientOptions } from "./ui/options";
/**
 * Telas dos Guias: a lista (filtro de situação na URL) e o guia aberto (`?guia=`), com rascunho, passos, prévia,
 * publicação versionada, histórico, "Tornar ativa", ativar e arquivar. Sem permissão de editar, tudo fica somente
 * leitura. O app injeta os campos de cada passo, a prévia do conteúdo, a abertura na tela real e os textos.
 */
export * from "./ui/hooks";
export { GuideDetailView, GuideHistory, GuideStatusControls, GuideVersionModal } from "./ui/GuideDetailView";
export { GuideEditor, GuidePublishDialog } from "./ui/GuideEditor";
export { GuidesList, NewGuideDialog } from "./ui/GuidesList";
export { formatGuideDateTime, GuiasOptionsProvider, useGuiasOptions } from "./ui/options";
export type { GuiasClientOptions, GuiasClientTexts, GuideContentPreviewComponent, GuideOpenOnScreenDialog, GuideStepFieldsComponent, GuideUnsavedGuard } from "./ui/options";
/** Card dos guias: lista ou o guia aberto, com a URL como fonte única. */
export declare function GuidesCard({ readOnly, options }: {
    readOnly?: boolean;
    options: GuiasClientOptions;
}): import("react").JSX.Element;
/** Adaptador de cliente: o card dos guias no editor padrão (acima dos campos da janela do guia). */
export declare function guiasClient(options: GuiasClientOptions): IntegrationClientAdapter;
