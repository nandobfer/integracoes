import { z } from "zod";
/**
 * Contrato do Redator de termos (módulo PURO, MON-13): a pergunta estruturada que o agente devolve, a resposta da tela,
 * a ação de cada turno, a proposta e as pendências. "Não sei" existe em toda pergunta (o servidor acrescenta) e vira
 * pendência; pendência bloqueia a publicação (decisão do dono, 01/12/2026).
 */
/** Chave da configuração do agente (`ai_feature_settings`) e origem do consumo. */
export declare const LEGAL_AI_AGENT: {
    readonly key: "legal-terms-interviewer";
    readonly label: "Redator de termos";
    readonly role: "Entrevista a pessoa sobre o site e propõe os termos de uso e a política de privacidade, sem inventar dados";
};
/** Temas da entrevista (checklist do agente e do guia do MCP). */
export declare const LEGAL_AI_TOPICS: readonly ["site", "controlador", "contas", "dados", "finalidades", "base-legal", "cookies", "cookies-terceiros", "compartilhamento", "transferencia-internacional", "retencao", "direitos", "encarregado", "contato", "seguranca", "menores", "alteracoes", "foro", "outros"];
export type LegalAiTopic = (typeof LEGAL_AI_TOPICS)[number];
export declare const LEGAL_AI_TOPIC_LABELS: Record<LegalAiTopic, string>;
/** Opção "Não sei": sempre a última de toda pergunta, exclusiva, e vira pendência. */
export declare const LEGAL_AI_DONT_KNOW_ID = "nao-sei";
export declare const LEGAL_AI_DONT_KNOW: {
    readonly id: "nao-sei";
    readonly rotulo: "Não sei";
    readonly descricao: "Fica como pendência no resumo";
};
/** Teto de perguntas por sessão: a partir dele, o agente precisa propor. */
export declare const LEGAL_AI_MAX_QUESTIONS = 40;
export declare const LEGAL_AI_REQUEST_MAX = 2000;
export declare const LEGAL_AI_ANSWER_TEXT_MAX = 2000;
export declare const LEGAL_AI_SUMMARY_MAX_ITEMS = 20;
export declare const LEGAL_AI_PENDING_MAX = 30;
/** Evento no canal `private-integration-termos` quando uma sessão muda. Payload mínimo: `{ sessaoId }`. */
export declare const LEGAL_AI_CHANGED_EVENT = "legal-ai-changed";
export declare const LEGAL_AI_SESSION_ID_PATTERN: RegExp;
export declare const LEGAL_AI_QUESTION_ID_PATTERN: RegExp;
export declare const LEGAL_AI_INTERRUPTED_MESSAGE = "A gera\u00E7\u00E3o foi interrompida (o servidor reiniciou ou a conex\u00E3o caiu). Tente de novo.";
export declare const LEGAL_AI_CANCELLED_MESSAGE = "Pedido cancelado. Use \"Tentar de novo\" para continuar a entrevista.";
export declare const LEGAL_AI_BASE_CHANGED_MESSAGE = "Outra vers\u00E3o foi publicada depois desta proposta. Revise e gere de novo.";
export declare const LEGAL_AI_REVISION_MESSAGE = "A proposta mudou enquanto voc\u00EA revisava. Confira a vers\u00E3o atual e publique de novo.";
export declare const LEGAL_AI_UNCHANGED_MESSAGE = "Os textos s\u00E3o iguais aos da vers\u00E3o vigente.";
export declare const legalAiPendingMessage: (count: number) => string;
export declare const legalAiOptionSchema: z.ZodObject<{
    id: z.ZodString;
    rotulo: z.ZodString;
    descricao: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type LegalAiOption = z.infer<typeof legalAiOptionSchema>;
/** Pergunta estruturada como o agente devolve (sem id e sem o "Não sei", que o servidor acrescenta). */
export declare const legalAiQuestionSchema: z.ZodObject<{
    tema: z.ZodEnum<{
        contas: "contas";
        site: "site";
        controlador: "controlador";
        dados: "dados";
        finalidades: "finalidades";
        "base-legal": "base-legal";
        cookies: "cookies";
        "cookies-terceiros": "cookies-terceiros";
        compartilhamento: "compartilhamento";
        "transferencia-internacional": "transferencia-internacional";
        retencao: "retencao";
        direitos: "direitos";
        encarregado: "encarregado";
        contato: "contato";
        seguranca: "seguranca";
        menores: "menores";
        alteracoes: "alteracoes";
        foro: "foro";
        outros: "outros";
    }>;
    pergunta: z.ZodString;
    contexto: z.ZodDefault<z.ZodString>;
    tipo: z.ZodEnum<{
        texto: "texto";
        unica: "unica";
        multipla: "multipla";
    }>;
    opcoes: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        rotulo: z.ZodString;
        descricao: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    textoLivre: z.ZodDefault<z.ZodObject<{
        permitido: z.ZodBoolean;
        rotulo: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    retomaPerguntaId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export type LegalAiQuestionInput = z.input<typeof legalAiQuestionSchema>;
export declare const legalAiPendingInputSchema: z.ZodObject<{
    tema: z.ZodEnum<{
        contas: "contas";
        site: "site";
        controlador: "controlador";
        dados: "dados";
        finalidades: "finalidades";
        "base-legal": "base-legal";
        cookies: "cookies";
        "cookies-terceiros": "cookies-terceiros";
        compartilhamento: "compartilhamento";
        "transferencia-internacional": "transferencia-internacional";
        retencao: "retencao";
        direitos: "direitos";
        encarregado: "encarregado";
        contato: "contato";
        seguranca: "seguranca";
        menores: "menores";
        alteracoes: "alteracoes";
        foro: "foro";
        outros: "outros";
    }>;
    descricao: z.ZodString;
}, z.core.$strict>;
/** Proposta: os dois textos completos, o resumo das mudanças e o que ficou pendente. */
export declare const legalAiProposalInputSchema: z.ZodObject<{
    termosDeUso: z.ZodString;
    politicaPrivacidade: z.ZodString;
    resumo: z.ZodArray<z.ZodString>;
    pendencias: z.ZodDefault<z.ZodArray<z.ZodObject<{
        tema: z.ZodEnum<{
            contas: "contas";
            site: "site";
            controlador: "controlador";
            dados: "dados";
            finalidades: "finalidades";
            "base-legal": "base-legal";
            cookies: "cookies";
            "cookies-terceiros": "cookies-terceiros";
            compartilhamento: "compartilhamento";
            "transferencia-internacional": "transferencia-internacional";
            retencao: "retencao";
            direitos: "direitos";
            encarregado: "encarregado";
            contato: "contato";
            seguranca: "seguranca";
            menores: "menores";
            alteracoes: "alteracoes";
            foro: "foro";
            outros: "outros";
        }>;
        descricao: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type LegalAiProposalInput = z.input<typeof legalAiProposalInputSchema>;
/** Ação de um turno do agente: UMA pergunta (R2) ou a proposta. */
export declare const legalAiActionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    acao: z.ZodLiteral<"perguntar">;
    comentario: z.ZodOptional<z.ZodString>;
    pergunta: z.ZodObject<{
        tema: z.ZodEnum<{
            contas: "contas";
            site: "site";
            controlador: "controlador";
            dados: "dados";
            finalidades: "finalidades";
            "base-legal": "base-legal";
            cookies: "cookies";
            "cookies-terceiros": "cookies-terceiros";
            compartilhamento: "compartilhamento";
            "transferencia-internacional": "transferencia-internacional";
            retencao: "retencao";
            direitos: "direitos";
            encarregado: "encarregado";
            contato: "contato";
            seguranca: "seguranca";
            menores: "menores";
            alteracoes: "alteracoes";
            foro: "foro";
            outros: "outros";
        }>;
        pergunta: z.ZodString;
        contexto: z.ZodDefault<z.ZodString>;
        tipo: z.ZodEnum<{
            texto: "texto";
            unica: "unica";
            multipla: "multipla";
        }>;
        opcoes: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            rotulo: z.ZodString;
            descricao: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        textoLivre: z.ZodDefault<z.ZodObject<{
            permitido: z.ZodBoolean;
            rotulo: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        retomaPerguntaId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    termosDeUso: z.ZodString;
    politicaPrivacidade: z.ZodString;
    resumo: z.ZodArray<z.ZodString>;
    pendencias: z.ZodDefault<z.ZodArray<z.ZodObject<{
        tema: z.ZodEnum<{
            contas: "contas";
            site: "site";
            controlador: "controlador";
            dados: "dados";
            finalidades: "finalidades";
            "base-legal": "base-legal";
            cookies: "cookies";
            "cookies-terceiros": "cookies-terceiros";
            compartilhamento: "compartilhamento";
            "transferencia-internacional": "transferencia-internacional";
            retencao: "retencao";
            direitos: "direitos";
            encarregado: "encarregado";
            contato: "contato";
            seguranca: "seguranca";
            menores: "menores";
            alteracoes: "alteracoes";
            foro: "foro";
            outros: "outros";
        }>;
        descricao: z.ZodString;
    }, z.core.$strict>>>;
    acao: z.ZodLiteral<"propor">;
}, z.core.$strict>], "acao">;
export type LegalAiAction = z.output<typeof legalAiActionSchema>;
export declare const legalAiAnswerSchema: z.ZodObject<{
    perguntaId: z.ZodString;
    opcoes: z.ZodArray<z.ZodString>;
    texto: z.ZodString;
}, z.core.$strict>;
export type LegalAiAnswerInput = z.input<typeof legalAiAnswerSchema>;
/** Respostas às pendências: as de "Não sei" pela pergunta de origem; as do agente, por texto. */
export declare const legalAiPendingAnswersSchema: z.ZodObject<{
    respostas: z.ZodArray<z.ZodObject<{
        pendenciaId: z.ZodString;
        opcoes: z.ZodArray<z.ZodString>;
        texto: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const legalAiStartSchema: z.ZodObject<{
    recomecar: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const legalAiAdjustSchema: z.ZodObject<{
    pedido: z.ZodString;
}, z.core.$strict>;
export declare const legalAiPublishSchema: z.ZodObject<{
    revisao: z.ZodNumber;
    notas: z.ZodDefault<z.ZodString>;
}, z.core.$strict>;
export type LegalAiChannel = "tela" | "mcp";
export type LegalAiStatus = "pensando" | "aguardando" | "proposta" | "erro" | "publicada" | "descartada";
export declare const LEGAL_AI_OPEN_STATUSES: readonly LegalAiStatus[];
export interface LegalAiQuestionDto {
    id: string;
    tema: LegalAiTopic;
    pergunta: string;
    contexto: string;
    tipo: "unica" | "multipla" | "texto";
    /** Opções na ordem, com "Não sei" sempre por último. */
    opcoes: {
        id: string;
        rotulo: string;
        descricao: string | null;
    }[];
    textoLivre: {
        permitido: boolean;
        rotulo: string | null;
    };
    /** Re-pergunta de uma pendência (a pergunta de origem). */
    retomaPerguntaId: string | null;
}
export interface LegalAiAnswerDto {
    perguntaId: string;
    opcoes: string[];
    rotulos: string[];
    texto: string;
    naoSei: boolean;
}
export interface LegalAiMessageDto {
    id: string;
    papel: "agente" | "usuario" | "sistema";
    tipo: "pergunta" | "resposta" | "comentario" | "ajuste" | "proposta" | "erro";
    em: string;
    texto: string | null;
    pergunta: LegalAiQuestionDto | null;
    resposta: LegalAiAnswerDto | null;
}
export interface LegalAiPendingDto {
    id: string;
    tema: LegalAiTopic;
    descricao: string;
    /** `nao-sei`: a pessoa respondeu "Não sei" (responde de novo pela mesma pergunta); `agente`: o agente declarou. */
    origem: "nao-sei" | "agente";
    perguntaId: string | null;
}
export interface LegalAiProposalDto {
    termosDeUso: string;
    politicaPrivacidade: string;
    resumo: string[];
    pendencias: LegalAiPendingDto[];
    igualVigente: boolean;
    publicavel: boolean;
    /** Por que não pode publicar (pendências, igual à vigente, fora de "proposta"). */
    motivo: string | null;
}
export interface LegalAiSessionDto {
    id: string;
    canal: LegalAiChannel;
    status: LegalAiStatus;
    versaoBase: number;
    revisao: number;
    mensagens: LegalAiMessageDto[];
    perguntaPendente: LegalAiQuestionDto | null;
    proposta: LegalAiProposalDto | null;
    erro: string | null;
    perguntasFeitas: number;
    versaoPublicada: number | null;
    criadoEm: string;
    atualizadoEm: string;
}
export interface LegalAiStateDto {
    disponivel: boolean;
    motivo: string | null;
    sessao: LegalAiSessionDto | null;
}
/** Pode publicar? (status, pendências e texto igual à vigente; a versão base e a revisão o servidor confere). */
export declare function legalAiPublishBlock(input: {
    status: LegalAiStatus;
    pendencias: readonly unknown[];
    igualVigente: boolean;
}): string | null;
