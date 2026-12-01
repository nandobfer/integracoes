/** Estado dos agentes compartilhado pelo editor (um só `useLandingAi` por tela). */
export declare const LandingAiContext: import("react").Context<{
    data: import("../api").LandingAiStateDto | undefined;
    isLoading: boolean;
    isError: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<import("../api").LandingAiStateDto, Error>>;
    busy: boolean;
    blockProposal: import("../../..").LandingAiProposalDto | null;
    pageProposal: import("../../..").LandingAiProposalDto | null;
    requestBlock: (blocoId: string, pedido: string, anexos: string[]) => Promise<import("../../..").LandingAiProposalDto | null>;
    requestPage: (pedido: string, anexos: string[]) => Promise<import("../../..").LandingAiProposalDto | null>;
    apply: (id: string, itens: string[] | null) => Promise<import("../../..").LandingAiProposalDto | null>;
    discard: (id: string, motivo?: "descartada" | "cancelada") => Promise<{
        ok: boolean;
    } | null>;
    undo: (id: string) => Promise<import("../../..").LandingAiProposalDto | null>;
} | null>;
export declare const useLandingAiContext: () => {
    data: import("../api").LandingAiStateDto | undefined;
    isLoading: boolean;
    isError: boolean;
    refetch: (options?: import("@tanstack/react-query").RefetchOptions) => Promise<import("@tanstack/react-query").QueryObserverResult<import("../api").LandingAiStateDto, Error>>;
    busy: boolean;
    blockProposal: import("../../..").LandingAiProposalDto | null;
    pageProposal: import("../../..").LandingAiProposalDto | null;
    requestBlock: (blocoId: string, pedido: string, anexos: string[]) => Promise<import("../../..").LandingAiProposalDto | null>;
    requestPage: (pedido: string, anexos: string[]) => Promise<import("../../..").LandingAiProposalDto | null>;
    apply: (id: string, itens: string[] | null) => Promise<import("../../..").LandingAiProposalDto | null>;
    discard: (id: string, motivo?: "descartada" | "cancelada") => Promise<{
        ok: boolean;
    } | null>;
    undo: (id: string) => Promise<import("../../..").LandingAiProposalDto | null>;
} | null;
export interface BlockAiTarget {
    blockId: string;
    point: {
        x: number;
        y: number;
    };
    /** Pedido já preenchido ("Tentar de novo" depois de um erro). */
    pedido?: string;
}
/**
 * "Pedir para a IA alterar este elemento": popover com o nome do elemento, "Descreva o que deve mudar", anexos e
 * "Gerar". A IA trava o elemento enquanto trabalha; a proposta aparece na prévia com "Aplicar" e "Descartar".
 */
export declare function BlockAiPopover({ target, onClose }: {
    target: BlockAiTarget | null;
    onClose(): void;
}): import("react").JSX.Element;
