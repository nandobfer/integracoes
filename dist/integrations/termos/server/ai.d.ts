import { type IntegrationsActor } from "../../../server/runtime";
import { type AiAgentSettings, type AiAgentSettingsDto } from "../../ia/agents/index";
import { type LegalAiAction, type LegalAiAnswerDto, type LegalAiChannel, type LegalAiMessageDto, type LegalAiPendingDto, type LegalAiQuestionDto, type LegalAiSessionDto, type LegalAiStateDto, type LegalAiStatus } from "../index";
/**
 * Redator de termos (SOMENTE servidor, MON-13): a entrevista da tela (uma pergunta por turno, "Não sei" sempre
 * presente), a proposta dos dois textos com o resumo e as pendências, e a publicação pela versão imutável de sempre.
 * Sem fila nem worker: cada turno roda numa promessa do próprio processo (cancelável, com teto de tempo), com o estado
 * em `legal_ai_sessions` e o aviso `legal-ai-changed` (payload `{ sessaoId }`) no canal da integração.
 *
 * Decisões do dono (01/12/2026): pendência bloqueia a publicação (tela, rotas e MCP); uma pergunta por turno; o MCP
 * não conversa com este agente (só propõe pelo guia da entrevista, canal `mcp`).
 */
export interface StoredLegalAiMessage extends Omit<LegalAiMessageDto, "em"> {
    em: Date;
}
export interface StoredLegalAiProposal {
    termosDeUso: string;
    politicaPrivacidade: string;
    resumo: string[];
    pendencias: LegalAiPendingDto[];
    igualVigente: boolean;
}
export interface StoredLegalAiSession {
    id: string;
    /** Quem conversa: a conta ou `token:<id>`. Só ele vê a sessão. */
    dono: string;
    canal: LegalAiChannel;
    status: LegalAiStatus;
    /** Vigente quando a proposta foi gerada (publicar exige que continue vigente). */
    versaoBase: number;
    /** Sobe a cada proposta nova (publicar exige a mesma). */
    revisao: number;
    mensagens: StoredLegalAiMessage[];
    perguntaPendente: LegalAiQuestionDto | null;
    proposta: StoredLegalAiProposal | null;
    erro: string | null;
    perguntasFeitas: number;
    versaoPublicada: number | null;
    /** Turno em andamento (CAS das gravações do turno) e desde quando. */
    turnoId: string | null;
    rodandoDesde: Date | null;
    instrucoesVersao: number;
    criadoEm: Date;
    atualizadoEm: Date;
}
export interface LegalAiUpdateGuard {
    status?: readonly LegalAiStatus[];
    turnoId?: string | null;
    revisao?: number;
}
export interface LegalAiStore {
    create(session: StoredLegalAiSession): Promise<void>;
    get(id: string): Promise<StoredLegalAiSession | null>;
    /** Sessão aberta (pensando, aguardando, proposta ou erro) de quem conversa, no canal. */
    findOpen(dono: string, canal: LegalAiChannel): Promise<StoredLegalAiSession | null>;
    /** Grava só se a sessão ainda casar com a guarda (`false` = mudou no meio). */
    update(id: string, patch: Partial<StoredLegalAiSession>, guard?: LegalAiUpdateGuard): Promise<boolean>;
    /** Sessões em "pensando" (reconciliação depois de um reinício). */
    listRunning(): Promise<StoredLegalAiSession[]>;
}
export interface LegalAiGenerateInput {
    settings: AiAgentSettings;
    instructions: string;
    prompt: string;
    signal: AbortSignal;
    subject: string;
}
export type LegalAiGenerate = (input: LegalAiGenerateInput) => Promise<string>;
export interface LegalAiOptions {
    store: LegalAiStore;
    loadSettings(): Promise<{
        settings: AiAgentSettings;
        isDefault: boolean;
    }>;
    saveSettings?(settings: AiAgentSettings, actorId: string): Promise<void>;
    /** Fatos fixos do app para o agente (ex.: nome do app e endereço público). Nunca dados que o app não garante. */
    contexto?: string;
    /** Testes injetam o modelo. Padrão: corrente de modelos do core de IA. */
    generate?: LegalAiGenerate;
    /** Teto técnico de um turno (padrão 5 min) e a folga para fechar o turno se o motor ignorar o abort (10 s). */
    turnTimeoutMs?: number;
    abortGraceMs?: number;
    /** Folga para considerar órfão um "pensando" sem turno vivo neste processo (padrão 30 s). */
    staleAfterMs?: number;
    /** Entidade da auditoria das propostas (padrão `TermosProposta`). */
    auditEntity?: string;
}
/** Configuração pelo core de IA da biblioteca (`ai_feature_settings`, auditada como `FeatureIA`). */
export declare function termosAiCoreSettings(): Pick<LegalAiOptions, "loadSettings" | "saveSettings">;
/** Pode usar o Redator agora? (ligado, com provedor e modelo). Sem `ai` configurado, o motivo diz isso. */
export declare function legalAiAvailability(): Promise<AiAgentSettingsDto>;
export declare function saveLegalAiSettings(input: unknown, actor: IntegrationsActor): Promise<AiAgentSettingsDto>;
/** Disponibilidade do Redator para o teste do hub "Agentes" (lida na hora). */
export declare function termosAiAgentChecks(): () => Promise<import("../../ia/agents/server").AiAgentCheck[]>;
/**
 * Normaliza a pergunta do agente: id novo, "Não sei" do modelo removido e o nosso acrescentado por último (inclusive
 * em "texto"), 2 a 8 alternativas nas de escolha e `retomaPerguntaId` só para uma pergunta que existe.
 * @throws {string} o motivo (vai para a rodada de correção)
 */
export declare function normalizeLegalAiQuestion(raw: Extract<LegalAiAction, {
    acao: "perguntar";
}>["pergunta"], session: Pick<StoredLegalAiSession, "mensagens">): LegalAiQuestionDto;
/** Confere a resposta contra a pergunta ("Não sei" exclusivo; única, múltipla e texto). @throws {DomainError} 400 */
export declare function validateLegalAiAnswer(question: LegalAiQuestionDto, input: {
    opcoes: readonly string[];
    texto: string;
}): LegalAiAnswerDto;
/** Pendências de "Não sei" ainda abertas: a última resposta à pergunta de origem (ou às re-perguntas dela) é "Não sei". */
export declare function dontKnowPendencies(session: Pick<StoredLegalAiSession, "mensagens">): LegalAiPendingDto[];
export declare function toLegalAiSessionDto(session: StoredLegalAiSession): LegalAiSessionDto;
/** Há turno vivo neste processo? (testes) */
export declare function legalAiTurnRunning(sessaoId: string): boolean;
/** Waiter dos testes: espera o turno vivo da sessão terminar. */
export declare function waitLegalAiIdle(sessaoId: string, timeoutMs?: number): Promise<void>;
/** Gancho do agendador: sessões em "pensando" sem turno vivo há mais que a folga viram erro acionável. */
export declare function reconcileLegalAiSessions(now?: Date): Promise<string[]>;
/** Sessão de quem pede, no canal (404 para qualquer outra pessoa ou canal), já reconciliada. */
export declare function ownLegalAiSession(actor: IntegrationsActor, id: string, canal: LegalAiChannel): Promise<StoredLegalAiSession>;
/** Botão e diálogo: disponibilidade e a conversa aberta (canal tela) de quem pede. */
export declare function getLegalAiState(actor: IntegrationsActor): Promise<LegalAiStateDto>;
/** Começa a entrevista (ou devolve a aberta). `recomecar` descarta a aberta e começa outra. */
export declare function startLegalAiSession(actor: IntegrationsActor, input?: {
    recomecar?: boolean;
}): Promise<LegalAiSessionDto>;
/** Responde a pergunta pendente e dispara o próximo turno. */
export declare function answerLegalAiQuestion(actor: IntegrationsActor, id: string, input: unknown): Promise<LegalAiSessionDto>;
/** Responde pendências da proposta (as de "Não sei" pela pergunta de origem; as do agente, por texto) e pede outra proposta. */
export declare function answerLegalAiPendencies(actor: IntegrationsActor, id: string, input: unknown): Promise<LegalAiSessionDto>;
/** "Pedir ajuste" na proposta. */
export declare function adjustLegalAiProposal(actor: IntegrationsActor, id: string, input: {
    pedido: string;
}): Promise<LegalAiSessionDto>;
/** Cancela o turno em andamento: a conversa fica com erro acionável ("Tentar de novo"). */
export declare function cancelLegalAiTurn(actor: IntegrationsActor, id: string): Promise<LegalAiSessionDto>;
/** Repete o turno depois de um erro (o que fazer sai da própria conversa). */
export declare function retryLegalAiTurn(actor: IntegrationsActor, id: string): Promise<LegalAiSessionDto>;
/**
 * Publica a proposta (ação explícita de quem conversa; o agente nunca publica). Exige, nesta ordem: proposta pronta, a
 * mesma revisão, nenhuma pendência, texto diferente da vigente e a vigente ainda ser a base (409 sem gravar nada).
 */
export declare function publishLegalAiSession(actor: IntegrationsActor, id: string, input: {
    revisao: number;
    notas: string;
}, canal: LegalAiChannel): Promise<{
    versao: number;
    sessao: LegalAiSessionDto;
}>;
/** Descarta a conversa e a proposta: nenhuma versão é gravada. */
export declare function discardLegalAiSession(actor: IntegrationsActor, id: string, canal: LegalAiChannel): Promise<{
    descartada: true;
}>;
/**
 * Proposta de uma IA externa pelo MCP (canal `mcp`, sem o agente interno): grava (ou substitui) a proposta aberta da
 * credencial, com `revisao + 1` e a vigente de agora como base. Pendências declaradas bloqueiam a publicação.
 */
export declare function proposeLegalAiExternally(actor: IntegrationsActor, input: unknown): Promise<LegalAiSessionDto>;
/** Conversa aberta da credencial no canal MCP (ou `null`). */
export declare function openLegalAiExternalSession(actor: IntegrationsActor): Promise<LegalAiSessionDto | null>;
/** Para a tela de aprovação humana do MCP (leitura de confiança no servidor, sem checar o dono). */
export declare function getLegalAiSessionForApproval(id: string): Promise<LegalAiSessionDto | null>;
