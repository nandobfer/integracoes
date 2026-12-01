import { integrationDebugChannel } from "../../../core/definition"
import { runtime } from "../../../server/runtime"
import { DomainError, loggerFor, recordAudit } from "../../../server/services"
import {
    LEGAL_AI_BASE_CHANGED_MESSAGE,
    LEGAL_BASE_CHANGED_CODE,
    LEGAL_CONFLICT_MESSAGE,
    LEGAL_PUBLISHED_EVENT,
    LEGAL_VERSION_OUTDATED_CODE,
    LEGAL_VERSION_OUTDATED_MESSAGE,
    TERMOS_INTEGRATION_ID,
    type LegalAiChannel,
    type LegalOverviewDto,
    type LegalPublishInput,
    type LegalVersionDto,
    type LegalVersionSummary,
    type MyLegalDto,
} from "../index"
import type { LegalAiOptions } from "./ai"

/**
 * Versões dos Termos e privacidade (SOMENTE servidor): publicação imutável (400 com textos iguais aos da vigente; 409
 * quando outra publicação ganhou a corrida ou a vigente não é mais a base esperada), leitura da vigente e do histórico e
 * o aceite do usuário. O app injeta o armazenamento, os nomes e o pós-publicação por `termosServer({ ... })`.
 */

export interface StoredLegalVersion {
    versao: number
    termosDeUso: string
    politicaPrivacidade: string
    notas?: string | null
    publicadoPor: string
    publicadoEm: Date | string
}

export interface LegalStore {
    /** Versões da mais nova para a mais antiga (no máximo `limit`). */
    list(limit: number): Promise<StoredLegalVersion[]>
    find(versao: number): Promise<StoredLegalVersion | null>
    /** Cria a versão; `false` quando a versão já existe (outra publicação ganhou a corrida). */
    create(record: StoredLegalVersion): Promise<boolean>
    /** Aceite gravado do usuário (`null` sem aceite). */
    readAcceptance(userId: string): Promise<{ versao: number; aceitoEm: Date | string } | null>
    /** Grava o aceite do usuário ativo; `false` se o usuário não existe ou está inativo. */
    writeAcceptance(userId: string, versao: number, at: Date): Promise<boolean>
}

export interface TermosServerOptions {
    store: LegalStore
    /** Nomes de quem publicou, pelo id (para o histórico). */
    publisherNames?(ids: string[]): Promise<Map<string, string>>
    /** Depois de publicar (ex.: limpar o cache da versão vigente usado pela guarda de aceite). */
    onPublished?(versao: number): Promise<void> | void
    /** Entidades da auditoria (padrão `Termos` para a publicação e `Usuario` para o aceite). */
    auditEntity?: string
    acceptAuditEntity?: string
    /** Redator de termos (MON-13): sessões, configuração do agente e contexto do app. Sem ele, o botão mostra o motivo. */
    ai?: LegalAiOptions
}

let configured: TermosServerOptions | null = null

export function configureTermosServer(options: TermosServerOptions): void {
    configured = options
}

export function termosOptions(): TermosServerOptions {
    if (!configured) throw new Error("@nandobfer/integracoes/termos: registre termosServer({ ... }) no runtime")
    return configured
}

export const termosLog = () => loggerFor({ integrationId: TERMOS_INTEGRATION_ID })

async function names(ids: string[]): Promise<Map<string, string>> {
    return (await termosOptions().publisherNames?.([...new Set(ids)])) ?? new Map()
}

function summary(record: StoredLegalVersion, byId: Map<string, string>): LegalVersionSummary {
    return { versao: record.versao, publicadoEm: new Date(record.publicadoEm).toISOString(), publicadoPor: record.publicadoPor, publicadoPorNome: byId.get(record.publicadoPor) ?? null, notas: record.notas ?? "" }
}

function full(record: StoredLegalVersion, byId: Map<string, string>): LegalVersionDto {
    return { ...summary(record, byId), termosDeUso: record.termosDeUso, politicaPrivacidade: record.politicaPrivacidade }
}

export async function getLegalVersion(versao: number): Promise<LegalVersionDto | null> {
    const record = await termosOptions().store.find(versao)
    return record ? full(record, await names([record.publicadoPor])) : null
}

/** Versão vigente (texto completo) ou `null` sem publicação. */
export async function getCurrentLegal(): Promise<LegalVersionDto | null> {
    const [record] = await termosOptions().store.list(1)
    return record ? full(record, await names([record.publicadoPor])) : null
}

/** Vigente + histórico (as `limit` últimas; padrão 200). */
export async function getLegalOverview(limit = 200): Promise<LegalOverviewDto> {
    const records = await termosOptions().store.list(limit)
    const byId = await names(records.map((record) => record.publicadoPor))
    const current = records[0]
    return { vigente: current ? full(current, byId) : null, historico: records.map((record) => summary(record, byId)) }
}

export interface LegalPublishOptions {
    /** Versão que precisa ser a vigente agora (a base da proposta); outra vigente dá 409 `LEGAL_BASE_CHANGED`. */
    expectedCurrent?: number
    /** Origem da publicação, só na auditoria (o modelo das versões não muda). */
    audit?: { origem: "agente"; canal: LegalAiChannel; sessaoId: string }
}

/** Publica uma nova versão (imutável). Audita e avisa o card em tempo real só depois de gravar. */
export async function publishLegalVersion(input: Required<LegalPublishInput>, actorId: string, publish: LegalPublishOptions = {}): Promise<{ versao: number }> {
    const app = termosOptions()
    const [previous] = await app.store.list(1)
    if (publish.expectedCurrent !== undefined && (previous?.versao ?? 0) !== publish.expectedCurrent) throw new DomainError(409, LEGAL_AI_BASE_CHANGED_MESSAGE, LEGAL_BASE_CHANGED_CODE)
    if (previous && previous.termosDeUso === input.termosDeUso && previous.politicaPrivacidade === input.politicaPrivacidade) {
        throw new DomainError(400, "Os textos são iguais aos da versão vigente", "LEGAL_UNCHANGED")
    }
    const versao = (previous?.versao ?? 0) + 1
    const created = await app.store.create({ versao, termosDeUso: input.termosDeUso, politicaPrivacidade: input.politicaPrivacidade, notas: input.notas, publicadoPor: actorId, publicadoEm: new Date() })
    if (!created) throw new DomainError(409, LEGAL_CONFLICT_MESSAGE, "VERSION_CONFLICT")
    await app.onPublished?.(versao)
    await recordAudit({
        userId: actorId,
        entidade: app.auditEntity ?? "Termos",
        entidadeId: String(versao),
        acao: "PUBLICAR",
        antes: { versao: previous?.versao ?? 0 },
        depois: { versao, notas: input.notas, tamanhoTermos: input.termosDeUso.length, tamanhoPrivacidade: input.politicaPrivacidade.length, ...(publish.audit ?? {}) },
    })
    termosLog().info({ by: actorId, versao, origem: publish.audit?.origem ?? "tela" }, "[termos] Nova versão dos termos publicada")
    try {
        await runtime().realtime?.trigger(integrationDebugChannel(TERMOS_INTEGRATION_ID), LEGAL_PUBLISHED_EVENT, { versao })
    } catch (error) {
        termosLog().warn({ err: error instanceof Error ? error.message : String(error) }, "[termos] Falha ao avisar a publicação em tempo real")
    }
    return { versao }
}

/** Situação do usuário diante da versão vigente. */
export async function getMyLegal(userId: string): Promise<MyLegalDto> {
    const [aceite, vigente] = await Promise.all([termosOptions().store.readAcceptance(userId), getCurrentLegal()])
    return {
        vigente,
        versaoAceita: aceite?.versao ?? null,
        aceitoEm: aceite?.aceitoEm ? new Date(aceite.aceitoEm).toISOString() : null,
        aceiteNecessario: Boolean(vigente) && aceite?.versao !== vigente!.versao,
    }
}

/**
 * Registra o aceite da versão vigente (`current`, lida sem cache pelo app). 409 se não for a vigente; 401 se o
 * usuário não existe mais ou foi desativado.
 */
export async function acceptLegal(versao: number, userId: string, current: number): Promise<{ versao: number; aceitoEm: string }> {
    if (current < 1 || versao !== current) throw new DomainError(409, LEGAL_VERSION_OUTDATED_MESSAGE, LEGAL_VERSION_OUTDATED_CODE)
    const app = termosOptions()
    const aceitoEm = new Date()
    const before = await app.store.readAcceptance(userId)
    if (!(await app.store.writeAcceptance(userId, versao, aceitoEm))) throw new DomainError(401, "Sessão expirada", "UNAUTHENTICATED")
    await recordAudit({
        userId,
        entidade: app.acceptAuditEntity ?? "Usuario",
        entidadeId: userId,
        acao: "ACEITAR",
        antes: { aceiteTermos: before ? { versao: before.versao } : null },
        depois: { aceiteTermos: { versao, aceitoEm: aceitoEm.toISOString() } },
    })
    termosLog().info({ userId, versao }, "[termos] Termos aceitos")
    return { versao, aceitoEm: aceitoEm.toISOString() }
}
