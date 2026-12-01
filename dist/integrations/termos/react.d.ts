import { type ComponentType } from "react";
import { type IntegrationClientAdapter } from "../../react/adapter";
export { LegalAiButton, LEGAL_AI_READ_ONLY_MESSAGE } from "./react/ai/LegalAiButton";
export { LegalAiDialog } from "./react/ai/LegalAiDialog";
export { LegalAiProposalReview } from "./react/ai/LegalAiProposalReview";
export { LegalAiQuestion, legalAiAnswerBlock } from "./react/ai/LegalAiQuestion";
export { legalAiKeys, useLegalAiActions, useLegalAiRealtime, useLegalAiState } from "./react/ai/useLegalAi";
export { termosAiAgentTabs } from "./react/agents";
import { type LegalOverviewDto, type LegalVersionDto, type LegalVersionSummary } from "./index";
/** Campo de Markdown do app (editar e ver). */
export type LegalMarkdownField = ComponentType<{
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    disabled?: boolean;
}>;
/** Guarda de saída com alterações não salvas do app (aviso ao trocar de tela). */
export type LegalUnsavedGuard = ComponentType<{
    dirty: boolean;
    onDiscard: () => void;
}>;
export interface TermosClientOptions {
    MarkdownField?: LegalMarkdownField;
    UnsavedGuard?: LegalUnsavedGuard;
    /** Texto quando não há versão publicada. */
    emptyDescription?: string;
    /**
     * Botão "Construir com IA" (Redator de termos, MON-13). Ligue só com `termosServer({ ai })` no servidor; sem ele,
     * o card fica como antes.
     */
    ai?: boolean;
}
export declare const legalKeys: {
    all: readonly ["legal"];
    overview: () => readonly ["legal", "overview"];
    version: (versao: number) => readonly ["legal", "version", number];
};
export declare const formatLegalDateTime: (iso: string) => string;
export declare function useLegalOverview(): import("@tanstack/react-query").UseQueryResult<LegalOverviewDto, Error>;
export declare function useLegalVersion(versao: number | null): import("@tanstack/react-query").UseQueryResult<LegalVersionDto, Error>;
export declare function usePublishLegal(): import("@tanstack/react-query").UseMutationResult<{
    versao: number;
}, Error, {
    termosDeUso: string;
    politicaPrivacidade: string;
    notas?: string | undefined;
}, unknown>;
/** Nova versão publicada por outra pessoa: o card recarrega a vigente e o histórico. */
export declare function useLegalRealtime(): void;
/** Termos de uso e política de privacidade em abas (somente leitura). */
export declare function LegalTexts({ termosDeUso, politicaPrivacidade, scrollable }: {
    termosDeUso: string;
    politicaPrivacidade: string;
    scrollable?: boolean;
}): import("react").JSX.Element;
/**
 * Rascunho da próxima versão, a partir da vigente. Publicar exige confirmação: todos os usuários, inclusive quem
 * publica, precisam aceitar a nova versão. Textos iguais aos da vigente não são publicados. Sem `<form>`.
 */
export declare function LegalTermsEditor({ vigente, options }: {
    vigente: LegalVersionDto | null;
    options: TermosClientOptions;
}): import("react").JSX.Element;
/** Versões publicadas (da mais nova para a mais antiga), cada uma com "Ver". */
export declare function LegalHistoryList({ historico, vigente, onView }: {
    historico: LegalVersionSummary[];
    vigente: number | null;
    onView: (versao: number) => void;
}): import("react").JSX.Element;
/** Texto de uma versão publicada (o "Ver" do histórico). */
export declare function LegalVersionModal({ versao, onClose }: {
    versao: number | null;
    onClose: () => void;
}): import("react").JSX.Element;
/**
 * Termos de uso e política de privacidade em Markdown: cada publicação é uma versão imutável que todos precisam
 * aceitar; histórico com o texto de cada versão. Só leitura: a vigente, sem edição.
 */
export declare function LegalTermsCard({ readOnly, options }: {
    readOnly?: boolean;
    options?: TermosClientOptions;
}): import("react").JSX.Element;
/** Adaptador de cliente: o card dos termos no editor padrão. */
export declare function termosClient(options?: TermosClientOptions): IntegrationClientAdapter;
