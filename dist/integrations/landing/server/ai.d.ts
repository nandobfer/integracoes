import type { IntegrationsActor } from "../../../server/runtime";
import { type LandingBlock, type LandingDocument } from "../document/definition";
import { type LandingOp } from "../document/ops";
import { type LandingAiAgentKind, type LandingAiAgentSettings, type LandingAiConversationMessage, type LandingAiProposalDto } from "../editor-contract";
import { type LandingAiFile, type LandingAiGenerate } from "./ai-generate";
import { type LandingEditorDeps } from "./editor";
/**
 * Agentes de IA do editor da Landing Page (SOMENTE servidor). Sem fila nem worker: cada pedido roda numa promessa no
 * próprio processo (cancelável), com o estado gravado (`landing_ai_proposals`) e avisos em tempo real.
 *
 * - Designer de bloco: trava o elemento (motivo "ia"), gera, valida (mesmo id, tipo igual ou slot, schema e
 *   sanitizador) e deixa a proposta para "Aplicar" ou "Descartar".
 * - Designer da página: planeja (alterar/criar/remover), espera os elementos ficarem livres, trava todos e delega cada
 *   um ao Designer de bloco (até 3 ao mesmo tempo). Blocos já gerados pela IA só entram com aceite individual.
 * - Aplicar recalcula tudo sobre o rascunho ATUAL (não sobre a prévia guardada) e passa pela mesma gravação do editor.
 */
export interface StoredLandingAiProposal extends Omit<LandingAiProposalDto, "porNome" | "criadoEm" | "atualizadoEm"> {
    criadoEm: Date;
    atualizadoEm: Date;
    anexos: string[];
    /** Retrato de cada bloco no momento de aplicar (para "Desfazer proposta"). */
    aplicado: {
        blocoId: string;
        antes: LandingBlock | null;
        depois: LandingBlock | null;
        posicao: {
            secaoId: string;
            indice: number;
        } | null;
    }[];
    /** Movimento aplicado (página e seções): a operação que desfaz e o valor que ficou. */
    movimentoAplicado?: {
        desfazer: LandingOp;
        depois: unknown;
    }[];
}
export interface LandingAiStore {
    create(proposal: StoredLandingAiProposal): Promise<void>;
    get(id: string): Promise<StoredLandingAiProposal | null>;
    update(id: string, patch: Partial<StoredLandingAiProposal>): Promise<void>;
    /** Propostas abertas de uma sessão (as que ainda podem ser aplicadas, descartadas ou desfeitas). */
    listOpen(): Promise<StoredLandingAiProposal[]>;
    getConversation(por: string): Promise<LandingAiConversationMessage[]>;
    appendConversation(por: string, messages: LandingAiConversationMessage[]): Promise<void>;
}
export interface LandingAiOptions {
    store: LandingAiStore;
    /** Configuração salva do agente (core de agentes do app). */
    loadSettings(kind: LandingAiAgentKind): Promise<{
        settings: LandingAiAgentSettings;
        isDefault: boolean;
    }>;
    saveSettings?(kind: LandingAiAgentKind, settings: LandingAiAgentSettings, actorId: string): Promise<void>;
    /** Sobre a marca (tom, o que não prometer...), acrescentado às instruções dos dois agentes. */
    contexto?: string;
    /** Geração (padrão: core de IA da biblioteca). */
    generate?: LandingAiGenerate;
    /** Lê um anexo enviado (`landing_files`). */
    readFile?(id: string): Promise<LandingAiFile | null>;
    /** Espera entre conferências das travas (padrão 2 s). */
    waitMs?: number;
    /** Intervalo do sinal das travas da IA enquanto o servidor trabalha (padrão 10 s). */
    lockHeartbeatMs?: number;
}
export declare const LANDING_AI_INTERRUPTED_MESSAGE = "A gera\u00E7\u00E3o foi interrompida (o servidor reiniciou ou a conex\u00E3o caiu). Tente de novo.";
/** Pedidos de fora do navegador (MCP): o servidor mantém o sinal das travas enquanto houver interação recente. */
export interface LandingAiRequestOptions {
    /** Renova o sinal das travas da proposta (inclusive pronta) enquanto `touchLandingProposal` for chamado dentro deste prazo. */
    keepAliveMs?: number;
}
/** Interação do cliente sem navegador com a proposta: renova o prazo do `keepAliveMs`. `false` = a proposta não é mantida. */
export declare function touchLandingProposal(id: string): boolean;
export declare function toProposalDto(deps: LandingEditorDeps, proposal: StoredLandingAiProposal): Promise<LandingAiProposalDto>;
export declare function landingAiAvailability(deps: LandingEditorDeps, kind: LandingAiAgentKind): Promise<{
    settings: LandingAiAgentSettings;
    disponivel: boolean;
    motivo: string | null;
    isDefault: boolean;
}>;
export declare function saveLandingAiSettings(deps: LandingEditorDeps, kind: LandingAiAgentKind, input: unknown, actor: IntegrationsActor): Promise<void>;
/**
 * Valida a resposta do Designer de bloco: mesmo id, tipo igual (ou slot), schema e sanitizador. Só as chaves de topo de
 * um bloco são lidas da resposta: uma chave a mais (ex.: `secao`, copiada do contexto do pedido) fica de fora, com log;
 * o conteúdo continua passando pelo schema estrito.
 */
export declare function validateDesignedBlock(deps: LandingEditorDeps, doc: LandingDocument, current: LandingBlock, answer: unknown): {
    block: LandingBlock;
} | {
    recusa: string;
    alternativa: string | null;
};
/** Espera de teste: resolve quando a proposta termina de gerar (só para testes). */
export declare function waitLandingAiIdle(id: string): Promise<void>;
/** "Pedir para a IA alterar este elemento": valida, confere a disponibilidade e as travas e começa a gerar. */
export declare function requestBlockDesign(deps: LandingEditorDeps, input: {
    blocoId: string;
    pedido: string;
    anexos: string[];
    clientId: string;
}, actor: IntegrationsActor, options?: LandingAiRequestOptions): Promise<LandingAiProposalDto>;
/** Designer da página: planeja, espera os elementos livres, trava e delega (no máximo 3 ao mesmo tempo). */
export declare function requestPageDesign(deps: LandingEditorDeps, input: {
    pedido: string;
    anexos: string[];
    clientId: string;
}, actor: IntegrationsActor, requestOptions?: LandingAiRequestOptions): Promise<LandingAiProposalDto>;
/**
 * Aplica a proposta (inteira ou os itens escolhidos) sobre o rascunho ATUAL: cada bloco alterado substitui o atual,
 * os novos entram no lugar indicado e os removidos saem — tudo numa gravação do editor (regras, schema, slots e travas
 * dos outros). Blocos que exigem aceite individual só entram quando escolhidos.
 */
export declare function applyLandingProposal(deps: LandingEditorDeps, id: string, input: {
    itens: string[] | null;
    clientId: string;
}, actor: IntegrationsActor): Promise<LandingAiProposalDto>;
/** Descarta (ou cancela a geração/espera): para o trabalho, solta as travas da IA. */
export declare function discardLandingProposal(deps: LandingEditorDeps, id: string, actor: IntegrationsActor | null, motivo?: "descartada" | "cancelada"): Promise<void>;
/**
 * "Desfazer proposta": volta cada bloco ao retrato de antes. Bloco que alguém mudou depois da aplicação é pulado, com
 * aviso (não desfaz por cima do trabalho de outra pessoa).
 */
export declare function undoLandingProposal(deps: LandingEditorDeps, id: string, clientId: string, actor: IntegrationsActor): Promise<LandingAiProposalDto>;
/** Travas da IA vencidas (quem pediu perdeu a conexão): as propostas delas são descartadas. */
export declare function discardProposalsOf(deps: LandingEditorDeps, proposalIds: string[]): Promise<void>;
/** Propostas abertas de QUEM PEDIU (pedido e conteúdo proposto não aparecem para as outras pessoas). */
export declare function listOpenProposals(deps: LandingEditorDeps, actorId: string): Promise<LandingAiProposalDto[]>;
/** Uma proposta, só para quem pediu (para as outras pessoas, 404: nem a existência vaza). */
export declare function getProposal(deps: LandingEditorDeps, id: string, actorId: string): Promise<LandingAiProposalDto>;
export declare function landingConversation(deps: LandingEditorDeps, actorId: string): Promise<LandingAiConversationMessage[]>;
