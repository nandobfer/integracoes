import { type GuideContent, type GuideDetailDto, type GuideRouteOptionDto, type GuideSituation, type GuideSummaryDto, type GuideTargetOptionDto, type GuideVersionDto } from "../index";
/** Chaves do TanStack Query (as mesmas da exibição na tela do app: `["guides", ...]`). */
export declare const guidesAdminKeys: {
    all: readonly ["guides"];
    admin: () => readonly ["guides", "admin"];
    list: (situacao: string) => readonly ["guides", "admin", "list", string];
    detail: (id: string) => readonly ["guides", "admin", "detail", string];
    version: (id: string, versao: number) => readonly ["guides", "admin", "version", string, number];
    routes: () => readonly ["guides", "admin", "routes"];
    targets: (rota: string) => readonly ["guides", "admin", "targets", string];
};
export declare function useGuidesList(situacao: GuideSituation, enabled?: boolean): import("@tanstack/react-query").UseQueryResult<{
    guias: GuideSummaryDto[];
    aviso: string | null;
}, Error>;
export declare function useGuideDetail(id: string | null): import("@tanstack/react-query").UseQueryResult<GuideDetailDto, Error>;
export declare function useGuideVersion(id: string | null, versao: number | null): import("@tanstack/react-query").UseQueryResult<GuideVersionDto, Error>;
export declare function useGuideRoutes(enabled?: boolean): import("@tanstack/react-query").UseQueryResult<GuideRouteOptionDto[], Error>;
export declare function useGuideTargets(rota: string | null): import("@tanstack/react-query").UseQueryResult<GuideTargetOptionDto[], Error>;
export declare function useCreateGuide(): import("@tanstack/react-query").UseMutationResult<{
    id: string;
    rev: number;
}, Error, {
    rota: string;
    titulo: string;
}, unknown>;
export declare function useSaveGuideDraft(id: string): import("@tanstack/react-query").UseMutationResult<{
    rev: number;
}, Error, {
    rev: number;
    conteudo: GuideContent;
}, unknown>;
export declare function useDiscardGuideDraft(id: string): import("@tanstack/react-query").UseMutationResult<{
    rev: number;
}, Error, number, unknown>;
export declare function usePublishGuide(id: string): import("@tanstack/react-query").UseMutationResult<{
    versao: number;
    rev: number;
}, Error, {
    rev: number;
    notas: string;
    reexibir: boolean;
    conteudo?: GuideContent;
}, unknown>;
export declare function useActivateGuideVersion(id: string): import("@tanstack/react-query").UseMutationResult<{
    versao: number;
    rev: number;
}, Error, {
    versao: number;
    rev: number;
}, unknown>;
export declare function useGuideStatus(id: string): import("@tanstack/react-query").UseMutationResult<{
    rev: number;
}, Error, {
    rev: number;
    ativo?: boolean;
    arquivado?: boolean;
}, unknown>;
/** Guia alterado por outra pessoa (ou por um agente): o card recarrega. */
export declare function useGuidesRealtime(enabled?: boolean): void;
