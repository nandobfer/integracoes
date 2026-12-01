import { type LegalAiSessionDto, type LegalAiStateDto } from "../../index";
/**
 * Dados do Redator de termos na tela: o estado (disponibilidade + conversa aberta de quem vê), as ações da conversa e
 * o tempo real (`legal-ai-changed`, payload `{ sessaoId }`). Sem tempo real, relê a cada 2 s enquanto o agente pensa.
 */
export declare const legalAiKeys: {
    state: readonly ["legal", "ai"];
};
export declare function useLegalAiState(enabled?: boolean): import("@tanstack/react-query").UseQueryResult<LegalAiStateDto, Error>;
/** Releitura do estado quando uma conversa muda (o payload só diz qual; quem não é dono não a vê). */
export declare function useLegalAiRealtime(enabled?: boolean): void;
type Action = {
    kind: "comecar";
    recomecar?: boolean;
} | {
    kind: "responder";
    perguntaId: string;
    opcoes: string[];
    texto: string;
} | {
    kind: "pendencias";
    respostas: {
        pendenciaId: string;
        opcoes: string[];
        texto: string;
    }[];
} | {
    kind: "ajuste";
    pedido: string;
} | {
    kind: "cancelar";
} | {
    kind: "tentar-de-novo";
} | {
    kind: "descartar";
};
/** Ações da conversa (toda resposta do servidor substitui o estado; erro aparece em toast e relê o estado). */
export declare function useLegalAiActions(sessaoId: string | null): {
    action: import("@tanstack/react-query").UseMutationResult<LegalAiSessionDto | null, Error, Action, unknown>;
    publish: import("@tanstack/react-query").UseMutationResult<{
        versao: number;
        sessao: LegalAiSessionDto;
    }, Error, {
        revisao: number;
        notas: string;
    }, unknown>;
};
export {};
