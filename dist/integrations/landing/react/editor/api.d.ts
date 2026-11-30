import type { LandingDocument } from "../../document/model";
import type { LandingCssDto, LandingDraftDto, LandingDraftPatchInput, LandingDraftPatchResult, LandingDraftSummaryDto, LandingEditorStateDto } from "../../editor-contract";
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
    version: (versao: number) => Promise<LandingVersionDto<LandingDocument>>;
};
export declare function useLandingEditorState(): import("@tanstack/react-query").UseQueryResult<LandingEditorStateDto, Error>;
export declare function useLandingDraftSummary(revisao: number, enabled: boolean): import("@tanstack/react-query").UseQueryResult<LandingDraftSummaryDto, Error>;
export declare function useLandingVersionDocument(versao: number | null): import("@tanstack/react-query").UseQueryResult<LandingVersionDto<LandingDocument>, Error>;
export declare function useInvalidateLandingEditor(): () => Promise<void>;
export declare function useLandingEditorMutation<I, O>(fn: (input: I) => Promise<O>): import("@tanstack/react-query").UseMutationResult<O, Error, I, unknown>;
