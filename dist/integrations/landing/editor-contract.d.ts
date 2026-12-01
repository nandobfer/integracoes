import { z } from "zod";
import type { LandingDiff } from "./document/diff";
import type { LandingBlock, LandingDocument } from "./document/definition";
/**
 * Contrato do editor da Landing Page (módulo PURO): capacidades, rascunho no servidor, eventos de tempo real e os
 * corpos das rotas. Os schemas de escrita são estritos e sem `.default()`.
 */
/** Canal de presença do editor: só quem edita o rascunho. Eventos do servidor e client events (cursor e seleção). */
export declare const LANDING_EDITOR_CHANNEL = "presence-integration-landing-editor";
export declare const LANDING_EDITOR_EVENTS: {
    /** Rascunho alterado: `{ revisao, clientId, por, porNome, blocos, secoes }`. */
    readonly patched: "landing-draft-patched";
    /** Rascunho trocado inteiro (descartado ou restaurado): `{ revisao, motivo, por, porNome }`. */
    readonly reset: "landing-draft-reset";
    /** Versão publicada a partir do rascunho: `{ versao, por, porNome }`. */
    readonly published: "landing-draft-published";
    /** Travas mudaram: `{ blocos }`. */
    readonly locks: "landing-locks-changed";
    /** Proposta ou conversa de IA mudou: `{ id, tipo, status }`. */
    readonly ai: "landing-ai-changed";
};
/** Client events (sem gravação; o formato é conferido ao receber). */
export declare const LANDING_CLIENT_EVENTS: {
    readonly cursor: "client-cursor";
    readonly selection: "client-selection";
};
/** O que a pessoa pode fazer no editor (UI e API). */
export interface LandingAbilities {
    ver: boolean;
    editar: boolean;
    ia: boolean;
    publicar: boolean;
}
export declare const LANDING_NO_ABILITIES: LandingAbilities;
export declare const LANDING_ABILITY_MESSAGES: {
    readonly ver: "Você não tem permissão para ver a página de apresentação.";
    readonly editar: "Você não tem permissão para editar o rascunho da página de apresentação.";
    readonly ia: "Você não tem permissão para usar os agentes de IA da página de apresentação.";
    readonly publicar: "Você não tem permissão para publicar nem descartar o rascunho.";
};
export declare const LANDING_HISTORY_ACTIONS: readonly ["editar", "estrutura", "restaurar", "descartar", "ia", "publicar"];
export type LandingHistoryAction = (typeof LANDING_HISTORY_ACTIONS)[number];
export interface LandingDraftHistoryEntry {
    em: string;
    por: string;
    porNome: string | null;
    acao: LandingHistoryAction;
    descricao: string;
    /** Pedido feito à IA que originou a alteração. */
    pedido: string | null;
}
export interface LandingDraftDto {
    documento: LandingDocument;
    revisao: number;
    /** Versão vigente quando o rascunho foi criado ou atualizado pela última publicação (0 = conteúdo de fábrica). */
    baseVersao: number;
    atualizadoEm: string;
    historico: LandingDraftHistoryEntry[];
}
export interface LandingEditorVersion {
    versao: number;
    publicadoEm: string;
    publicadoPor: string;
    publicadoPorNome: string | null;
    notas: string;
}
export interface LandingEditorStateDto {
    capacidades: LandingAbilities;
    /** Vigente (`null` = conteúdo de fábrica) e histórico das versões publicadas. */
    vigente: LandingEditorVersion | null;
    historico: LandingEditorVersion[];
    /** Documento vigente (ou o de fábrica): base do resumo e da prévia de quem só vê. */
    documentoVigente: LandingDocument;
    /** Rascunho no servidor (`null` para quem só vê). */
    rascunho: LandingDraftDto | null;
}
export interface LandingDraftSummaryDto {
    diff: LandingDiff;
    texto: string;
    avisos: string[];
    proximaVersao: number;
}
export declare const LANDING_CLIENT_ID_PATTERN: RegExp;
export declare const landingDraftPatchSchema: z.ZodObject<{
    revisao: z.ZodNumber;
    clientId: z.ZodString;
    ops: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        op: z.ZodLiteral<"set-field">;
        bloco: z.ZodString;
        campo: z.ZodString;
        valor: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"set-style">;
        bloco: z.ZodString;
        campo: z.ZodEnum<{
            tamanho: "tamanho";
            fonte: "fonte";
            cor: "cor";
            peso: "peso";
            alturaLinha: "alturaLinha";
            alinhamento: "alinhamento";
        }>;
        valor: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"set-block-spacing">;
        bloco: z.ZodString;
        campo: z.ZodEnum<{
            depois: "depois";
            antes: "antes";
        }>;
        valor: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"set-block-columns">;
        bloco: z.ZodString;
        valor: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"set-section">;
        secao: z.ZodString;
        campo: z.ZodEnum<{
            visivel: "visivel";
            rotuloMenu: "rotuloMenu";
            "layout.modo": "layout.modo";
            "layout.colunas": "layout.colunas";
            "espacamento.topo": "espacamento.topo";
            "espacamento.base": "espacamento.base";
            "espacamento.gap": "espacamento.gap";
        }>;
        valor: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"set-seo">;
        campo: z.ZodEnum<{
            titulo: "titulo";
            descricao: "descricao";
        }>;
        valor: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"insert-block">;
        secao: z.ZodString;
        indice: z.ZodNumber;
        bloco: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"remove-block">;
        bloco: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"move-block">;
        bloco: z.ZodString;
        secao: z.ZodString;
        indice: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"replace-block">;
        bloco: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"insert-section">;
        indice: z.ZodNumber;
        secao: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"remove-section">;
        secao: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"move-section">;
        secao: z.ZodString;
        indice: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"set-motion">;
        alvo: z.ZodEnum<{
            secao: "secao";
            bloco: "bloco";
            pagina: "pagina";
        }>;
        id: z.ZodOptional<z.ZodString>;
        campo: z.ZodEnum<{
            [x: string]: string;
        }>;
        valor: z.ZodUnknown;
    }, z.core.$strict>], "op">>;
    confirmar: z.ZodBoolean;
}, z.core.$strict>;
export type LandingDraftPatchInput = z.infer<typeof landingDraftPatchSchema>;
export interface LandingDraftPatchResult {
    revisao: number;
    documento: LandingDocument;
}
export declare const landingDraftCssSchema: z.ZodObject<{
    documento: z.ZodUnknown;
}, z.core.$strict>;
export interface LandingCssDto {
    hash: string;
    css: string;
    /** Classes que não geraram estilo (escritas errado ou inexistentes). */
    classesInvalidas: string[];
}
export declare const landingRestoreSchema: z.ZodObject<{
    versao: z.ZodNumber;
}, z.core.$strict>;
export declare const LANDING_PUBLISH_NOTES_MAX = 500;
export declare const landingEditorPublishSchema: z.ZodObject<{
    revisao: z.ZodNumber;
    notas: z.ZodString;
}, z.core.$strict>;
export declare const LANDING_DRAFT_CHANGED_MESSAGE = "O rascunho mudou enquanto voc\u00EA revisava. Confira a pr\u00E9via e publique de novo.";
export declare const LANDING_RESET_CHANGED_MESSAGE = "O rascunho mudou depois desta revis\u00E3o: nada foi descartado nem substitu\u00EDdo. Confira as altera\u00E7\u00F5es novas e pe\u00E7a de novo com a revis\u00E3o atual.";
export declare const LANDING_CSS_FAILED_MESSAGE = "N\u00E3o foi poss\u00EDvel gerar o estilo da p\u00E1gina. Revise as classes dos slots e tente de novo.";
/** Trava vence com 30 s sem sinal (sinal a cada 10 s) ou 5 min sem interação. */
export declare const LANDING_LOCK_SIGNAL_MS = 30000;
export declare const LANDING_LOCK_HEARTBEAT_MS = 10000;
export declare const LANDING_LOCK_IDLE_MS: number;
export type LandingLockReason = "pessoa" | "ia";
export interface LandingLockDto {
    blocoId: string;
    dono: string;
    donoNome: string | null;
    clientId: string;
    motivo: LandingLockReason;
    propostaId: string | null;
}
export declare const landingLockSchema: z.ZodObject<{
    blocoId: z.ZodString;
    clientId: z.ZodString;
}, z.core.$strict>;
export declare const landingHeartbeatSchema: z.ZodObject<{
    clientId: z.ZodString;
    interacao: z.ZodBoolean;
}, z.core.$strict>;
/** Client event do cursor: posição na PÁGINA (px), no modo da prévia de quem envia. Validado ao receber. */
export declare const landingCursorEventSchema: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
    modo: z.ZodEnum<{
        desktop: "desktop";
        celular: "celular";
    }>;
}, z.core.$strict>;
/** Client event da seleção: o elemento selecionado (ou nenhum). */
export declare const landingSelectionEventSchema: z.ZodObject<{
    blocoId: z.ZodNullable<z.ZodString>;
    secaoId: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
/** No máximo 10 client events por segundo (cursor e seleção). */
export declare const LANDING_CLIENT_EVENT_INTERVAL_MS = 100;
/** Chaves das configurações dos agentes (`ai_feature_settings`), abas em Integrações › Agentes. */
export declare const LANDING_AI_AGENTS: {
    readonly bloco: {
        readonly key: "landing-block-designer";
        readonly label: "Designer de bloco";
        readonly role: "Altera um elemento da página de apresentação a partir de um pedido, sem sair das regras do editor";
    };
    readonly pagina: {
        readonly key: "landing-page-designer";
        readonly label: "Designer da página";
        readonly role: "Conversa sobre a página inteira, planeja as mudanças e delega cada elemento ao Designer de bloco";
    };
};
export type LandingAiAgentKind = keyof typeof LANDING_AI_AGENTS;
/** Configuração de um agente da landing (escrita: estrita e sem defaults). */
export declare const landingAiAgentSettingsSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    provider: z.ZodNullable<z.ZodString>;
    model: z.ZodNullable<z.ZodString>;
    agent: z.ZodNullable<z.ZodString>;
    variant: z.ZodNullable<z.ZodString>;
    temperature: z.ZodNullable<z.ZodNumber>;
    maxOutputTokens: z.ZodNullable<z.ZodNumber>;
    fallbacks: z.ZodArray<z.ZodObject<{
        model: z.ZodString;
        variant: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>>;
    instrucoes: z.ZodString;
}, z.core.$strict>;
export type LandingAiAgentSettings = z.infer<typeof landingAiAgentSettingsSchema>;
export declare const LANDING_AI_AGENT_DEFAULTS: LandingAiAgentSettings;
export interface LandingAiAgentSettingsDto {
    settings: LandingAiAgentSettings;
    isDefault: boolean;
    disponivel: boolean;
    motivo: string | null;
}
export declare const LANDING_AI_MAX_ATTACHMENTS = 5;
export declare const LANDING_AI_REQUEST_MAX = 2000;
export declare const landingAiBlockRequestSchema: z.ZodObject<{
    blocoId: z.ZodString;
    pedido: z.ZodString;
    anexos: z.ZodArray<z.ZodString>;
    clientId: z.ZodString;
}, z.core.$strict>;
export declare const landingAiPageRequestSchema: z.ZodObject<{
    pedido: z.ZodString;
    anexos: z.ZodArray<z.ZodString>;
    clientId: z.ZodString;
}, z.core.$strict>;
export declare const landingAiApplySchema: z.ZodObject<{
    itens: z.ZodNullable<z.ZodArray<z.ZodString>>;
    clientId: z.ZodString;
}, z.core.$strict>;
export type LandingAiProposalStatus = "planejando" | "aguardando" | "gerando" | "pronta" | "erro" | "aplicada" | "descartada" | "cancelada" | "desfeita";
export type LandingAiItemStatus = "pendente" | "gerando" | "pronto" | "erro" | "recusado" | "aplicado" | "pulado" | "desfeito";
export interface LandingAiProposalItem {
    /** Bloco alterado, criado ou removido. */
    blocoId: string;
    rotulo: string;
    acao: "alterar" | "criar" | "remover";
    status: LandingAiItemStatus;
    /** Bloco proposto (`null` ao remover ou sem resposta). */
    depois: LandingBlock | null;
    /** Onde entra o bloco novo. */
    destino: {
        secaoId: string;
        indice: number;
    } | null;
    instrucao: string;
    /** A IA recusou (motivo) e sugeriu outra coisa. */
    recusa: string | null;
    alternativa: string | null;
    erro: string | null;
    /** Bloco gerado pela IA antes: só entra com aceite individual. */
    exigeAceite: boolean;
}
export interface LandingAiProposalDto {
    id: string;
    tipo: LandingAiAgentKind;
    status: LandingAiProposalStatus;
    pedido: string;
    por: string;
    porNome: string | null;
    clientId: string;
    /** Resposta do Designer da página, recusa ou erro (texto para a pessoa). */
    mensagem: string | null;
    /** Elementos ocupados por outras pessoas (espera antes de travar). */
    aguardando: {
        blocoId: string;
        rotulo: string;
        nome: string | null;
    }[];
    itens: LandingAiProposalItem[];
    criadoEm: string;
    atualizadoEm: string;
    /** Avisos ao aplicar ou desfazer (ex.: elemento alterado depois, pulado). */
    avisos: string[];
    /** Movimento proposto pelo Designer da página para a página e as seções (só os campos que mudam). */
    movimento?: LandingAiMotionProposal | null;
}
export interface LandingAiMotionProposal {
    pagina: Partial<Record<"ativo" | "rolagemSuave", unknown>> | null;
    secoes: {
        secaoId: string;
        rotulo: string;
        movimento: Partial<Record<"gatilho" | "sequencia" | "intervalo" | "detalhes", unknown>>;
    }[];
}
export interface LandingAiConversationMessage {
    papel: "pessoa" | "ia";
    texto: string;
    em: string;
    propostaId: string | null;
}
