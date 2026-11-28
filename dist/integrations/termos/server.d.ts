import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import type { IntegrationTester } from "../../server/tester";
import { type LegalOverviewDto, type LegalPublishInput, type LegalVersionDto, type MyLegalDto } from "./index";
/**
 * Servidor dos Termos e privacidade: publicação de versões imutáveis (400 com textos iguais aos da vigente; 409 quando
 * outra publicação ganhou a corrida), leitura da vigente e do histórico e o aceite do usuário. O app injeta o
 * armazenamento (`store`), os nomes de quem publicou e o que fazer depois de publicar (ex.: limpar o cache da versão).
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
}
export declare function getLegalVersion(versao: number): Promise<LegalVersionDto | null>;
/** Versão vigente (texto completo) ou `null` sem publicação. */
export declare function getCurrentLegal(): Promise<LegalVersionDto | null>;
/** Vigente + histórico (as 200 últimas). */
export declare function getLegalOverview(): Promise<LegalOverviewDto>;
/** Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. */
export declare function publishLegalVersion(input: Required<LegalPublishInput>, actorId: string): Promise<{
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
export declare const testTermos: IntegrationTester;
export declare const TERMOS_ROUTES: readonly IntegrationRoute[];
export declare function termosServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & TermosServerOptions): IntegrationServerAdapter;
