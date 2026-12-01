import { type LegalAiChannel, type LegalOverviewDto, type LegalPublishInput, type LegalVersionDto, type MyLegalDto } from "../index";
import type { LegalAiOptions } from "./ai";
/**
 * Versões dos Termos e privacidade (SOMENTE servidor): publicação imutável (400 com textos iguais aos da vigente; 409
 * quando outra publicação ganhou a corrida ou a vigente não é mais a base esperada), leitura da vigente e do histórico e
 * o aceite do usuário. O app injeta o armazenamento, os nomes e o pós-publicação por `termosServer({ ... })`.
 */
export interface StoredLegalVersion {
    versao: number;
    termosDeUso: string;
    politicaPrivacidade: string;
    notas?: string | null;
    publicadoPor: string;
    publicadoEm: Date | string;
}
export interface LegalStore {
    /** Versões da mais nova para a mais antiga (no máximo `limit`). */
    list(limit: number): Promise<StoredLegalVersion[]>;
    find(versao: number): Promise<StoredLegalVersion | null>;
    /** Cria a versão; `false` quando a versão já existe (outra publicação ganhou a corrida). */
    create(record: StoredLegalVersion): Promise<boolean>;
    /** Aceite gravado do usuário (`null` sem aceite). */
    readAcceptance(userId: string): Promise<{
        versao: number;
        aceitoEm: Date | string;
    } | null>;
    /** Grava o aceite do usuário ativo; `false` se o usuário não existe ou está inativo. */
    writeAcceptance(userId: string, versao: number, at: Date): Promise<boolean>;
}
export interface TermosServerOptions {
    store: LegalStore;
    /** Nomes de quem publicou, pelo id (para o histórico). */
    publisherNames?(ids: string[]): Promise<Map<string, string>>;
    /** Depois de publicar (ex.: limpar o cache da versão vigente usado pela guarda de aceite). */
    onPublished?(versao: number): Promise<void> | void;
    /** Entidades da auditoria (padrão `Termos` para a publicação e `Usuario` para o aceite). */
    auditEntity?: string;
    acceptAuditEntity?: string;
    /** Redator de termos (MON-13): sessões, configuração do agente e contexto do app. Sem ele, o botão mostra o motivo. */
    ai?: LegalAiOptions;
}
export declare function configureTermosServer(options: TermosServerOptions): void;
export declare function termosOptions(): TermosServerOptions;
export declare const termosLog: () => import("../../../server").ScopedLogger;
export declare function getLegalVersion(versao: number): Promise<LegalVersionDto | null>;
/** Versão vigente (texto completo) ou `null` sem publicação. */
export declare function getCurrentLegal(): Promise<LegalVersionDto | null>;
/** Vigente + histórico (as `limit` últimas; padrão 200). */
export declare function getLegalOverview(limit?: number): Promise<LegalOverviewDto>;
export interface LegalPublishOptions {
    /** Versão que precisa ser a vigente agora (a base da proposta); outra vigente dá 409 `LEGAL_BASE_CHANGED`. */
    expectedCurrent?: number;
    /** Origem da publicação, só na auditoria (o modelo das versões não muda). */
    audit?: {
        origem: "agente";
        canal: LegalAiChannel;
        sessaoId: string;
    };
}
/** Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. */
export declare function publishLegalVersion(input: Required<LegalPublishInput>, actorId: string, publish?: LegalPublishOptions): Promise<{
    versao: number;
}>;
/** Situação do usuário diante da versão vigente. */
export declare function getMyLegal(userId: string): Promise<MyLegalDto>;
/**
 * Registra o aceite da versão vigente (`current`, lida sem cache pelo app). 409 se não for a vigente; 401 se o
 * usuário não existe mais ou foi desativado.
 */
export declare function acceptLegal(versao: number, userId: string, current: number): Promise<{
    versao: number;
    aceitoEm: string;
}>;
