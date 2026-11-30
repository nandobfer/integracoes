import type { LandingDocument } from "../../document/definition";
import type { LandingAiConversationMessage, LandingAiProposalDto, LandingLockDto, LandingCssDto, LandingDraftDto, LandingDraftPatchInput, LandingDraftPatchResult, LandingDraftSummaryDto, LandingEditorStateDto } from "../../editor-contract";
import type { LandingVersionDto } from "../../index";
export declare const landingEditorKeys: {
    all: readonly ["landing", "editor"];
    state: () => readonly ["landing", "editor", "state"];
    summary: (revisao: number) => readonly ["landing", "editor", "summary", number];
    version: (versao: number) => readonly ["landing", "version", number];
};
export declare const landingEditorApi: {
    state: () => Promise<LandingEditorStateDto>;
    draft: () => Promise<LandingDraftDto>;
    patch: (input: LandingDraftPatchInput) => Promise<LandingDraftPatchResult>;
    css: (documento: LandingDocument, signal?: AbortSignal) => Promise<LandingCssDto>;
    summary: () => Promise<LandingDraftSummaryDto>;
    restore: (versao: number) => Promise<LandingDraftDto>;
    discard: () => Promise<LandingDraftDto>;
    publish: (input: {
        revisao: number;
        notas: string;
    }) => Promise<{
        versao: number;
    }>;
    locks: () => Promise<LandingLockDto[]>;
    lock: (input: {
        blocoId: string;
        clientId: string;
    }) => Promise<LandingLockDto[]>;
    unlock: (input: {
        blocoId: string;
        clientId: string;
    }) => Promise<{
        ok: boolean;
    }>;
    heartbeat: (input: {
        clientId: string;
        interacao: boolean;
    }) => Promise<{
        ok: boolean;
    }>;
    upload: (file: File, finalidade: "imagem" | "anexo") => Promise<{
        id: string;
        nome: string;
        tipo: string;
        tamanho: number;
        url: string | null;
    }>;
    ai: () => Promise<LandingAiStateDto>;
    aiBlock: (input: {
        blocoId: string;
        pedido: string;
        anexos: string[];
        clientId: string;
    }) => Promise<LandingAiProposalDto>;
    aiPage: (input: {
        pedido: string;
        anexos: string[];
        clientId: string;
    }) => Promise<LandingAiProposalDto>;
    aiApply: (id: string, input: {
        itens: string[] | null;
        clientId: string;
    }) => Promise<LandingAiProposalDto>;
    aiDiscard: (id: string, motivo?: "descartada" | "cancelada") => Promise<{
        ok: boolean;
    }>;
    aiUndo: (id: string, clientId: string) => Promise<LandingAiProposalDto>;
    version: (versao: number) => Promise<LandingVersionDto<LandingDocument>>;
};
export declare function useLandingEditorState(): import("@tanstack/react-query").UseQueryResult<LandingEditorStateDto, Error>;
export declare function useLandingDraftSummary(revisao: number, enabled: boolean): import("@tanstack/react-query").UseQueryResult<LandingDraftSummaryDto, Error>;
export declare function useLandingVersionDocument(versao: number | null): import("@tanstack/react-query").UseQueryResult<LandingVersionDto<LandingDocument>, Error>;
export declare function useInvalidateLandingEditor(): () => Promise<void>;
export declare function useLandingEditorMutation<I, O>(fn: (input: I) => Promise<O>): import("@tanstack/react-query").UseMutationResult<O, Error, I, unknown>;
export interface LandingAiStateDto {
    bloco: {
        disponivel: boolean;
        motivo: string | null;
    };
    pagina: {
        disponivel: boolean;
        motivo: string | null;
    };
    propostas: LandingAiProposalDto[];
    conversa: LandingAiConversationMessage[];
}
