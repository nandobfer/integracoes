import type { LandingBlock, LandingDocument } from "../../../document/definition";
import { type LandingAiProposalDto } from "../../../editor-contract";
export declare const isWorking: (proposal: Pick<LandingAiProposalDto, "status">) => boolean;
export declare function useLandingAi(enabled: boolean, clientId: string): {
    data: import("../api").LandingAiStateDto | undefined;
    isLoading: boolean;
    isError: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<import("../api").LandingAiStateDto, Error>>;
    busy: boolean;
    /** Proposta de bloco minha em andamento, pronta (a prévia mostra o bloco proposto) ou com erro (até fechar). */
    blockProposal: LandingAiProposalDto | null;
    /** Última proposta do Designer da página (aberta, aplicada ou com erro). */
    pageProposal: LandingAiProposalDto | null;
    requestBlock: (blocoId: string, pedido: string, anexos: string[]) => Promise<LandingAiProposalDto | null>;
    requestPage: (pedido: string, anexos: string[]) => Promise<LandingAiProposalDto | null>;
    apply: (id: string, itens: string[] | null) => Promise<LandingAiProposalDto | null>;
    discard: (id: string, motivo?: "descartada" | "cancelada") => Promise<{
        ok: boolean;
    } | null>;
    undo: (id: string) => Promise<LandingAiProposalDto | null>;
};
/** Documento com os itens prontos da proposta aplicados (só para a prévia; nada é gravado). */
export declare function previewProposal(doc: LandingDocument, proposal: LandingAiProposalDto, chosen?: ReadonlySet<string>): LandingDocument;
export type { LandingBlock };
