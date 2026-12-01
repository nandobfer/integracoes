import { type LegalAiQuestionDto } from "../../index";
/**
 * Pergunta estruturada do Redator de termos: `fieldset` com a pergunta na `legend`, o contexto e as alternativas como
 * cartões clicáveis (radio ou checkbox nativos: o teclado funciona sozinho), "Não sei" separado e exclusivo e o texto
 * livre quando a pergunta aceita. "Responder" fica desabilitado com o motivo até a resposta valer; Ctrl/Cmd+Enter envia.
 */
export interface LegalAiQuestionAnswer {
    opcoes: string[];
    texto: string;
}
/** Por que ainda não dá para responder (`null` = pode). Espelha a validação do servidor. */
export declare function legalAiAnswerBlock(question: LegalAiQuestionDto, answer: LegalAiQuestionAnswer): string | null;
export declare function LegalAiQuestion({ question, busy, submitLabel, onSubmit, autoFocus }: {
    question: LegalAiQuestionDto;
    busy?: boolean;
    submitLabel?: string;
    onSubmit: (answer: LegalAiQuestionAnswer) => void;
    autoFocus?: boolean;
}): import("react").JSX.Element;
