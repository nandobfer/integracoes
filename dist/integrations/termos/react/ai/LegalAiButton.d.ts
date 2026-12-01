import type { LegalVersionDto } from "../../index";
/**
 * "Construir com IA" no card dos termos: abre a conversa com o Redator de termos. Desabilitado com o motivo em texto
 * visível (ligado por `aria-describedby`) quando a conta não edita a integração ou o agente não está disponível; com
 * uma conversa aberta, continua mesmo com o agente desligado (para revisar, publicar ou descartar a proposta).
 */
export declare const LEGAL_AI_READ_ONLY_MESSAGE = "Sua conta n\u00E3o pode editar esta integra\u00E7\u00E3o.";
export declare function LegalAiButton({ readOnly, vigente }: {
    readOnly: boolean;
    vigente: LegalVersionDto | null;
}): import("react").JSX.Element;
