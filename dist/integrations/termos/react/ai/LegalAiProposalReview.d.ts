import { type LegalAiSessionDto, type LegalVersionDto } from "../../index";
/**
 * Revisão da proposta do Redator de termos: resumo das mudanças, pendências (cada uma com "Responder": a pergunta de
 * origem de novo, ou texto quando o agente a declarou), a comparação lado a lado com a vigente (abas Termos de uso |
 * Política de privacidade) e as ações. Publicar fica desabilitado com o motivo visível enquanto houver pendência (decisão
 * do dono, 01/12/2026), com texto igual à vigente ou sem permissão; sempre com confirmação.
 */
export interface LegalAiProposalReviewProps {
    session: LegalAiSessionDto;
    vigente: LegalVersionDto | null;
    /** Motivo de não poder publicar por permissão (somente leitura). */
    readOnlyReason?: string | null;
    busy?: boolean;
    publishing?: boolean;
    onAnswerPendencies(respostas: {
        pendenciaId: string;
        opcoes: string[];
        texto: string;
    }[]): void;
    onAdjust(pedido: string): void;
    onDiscard(): void;
    onPublish(notas: string): void;
}
export declare function LegalAiProposalReview({ session, vigente, readOnlyReason, busy, publishing, onAnswerPendencies, onAdjust, onDiscard, onPublish }: LegalAiProposalReviewProps): import("react").JSX.Element;
