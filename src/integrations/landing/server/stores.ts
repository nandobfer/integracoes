// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"
import { dbConnect } from "../../../server/services"
import type { LandingCssStore } from "./css"
import type { LandingDraftStore, StoredLandingDraft } from "./editor"
import type { LandingLockStore, StoredLandingLock } from "./locks"
import type { LandingFileStore, StoredLandingFile } from "./files"
import type { LandingAiStore, StoredLandingAiProposal } from "./ai"
import type { LandingAiConversationMessage, LandingAiProposalStatus } from "../editor-contract"

/**
 * Armazenamentos padrão do editor da Landing Page em Mongoose (SOMENTE servidor): o rascunho único
 * (`landing_drafts`, documento `_id: "rascunho"`) e o cache do CSS compilado (`landing_css`, por hash). O app pode
 * trocar qualquer um pelo próprio.
 */

const DRAFT_ID = "rascunho"

interface DraftDoc extends StoredLandingDraft {
    _id: string
}

const HistorySchema = new Schema(
    { em: { type: Date, required: true }, por: { type: String, required: true }, acao: { type: String, required: true }, descricao: { type: String, required: true }, pedido: { type: String, default: null } },
    { _id: false },
)

const DraftSchema = new Schema<DraftDoc>(
    {
        _id: { type: String, required: true },
        documento: { type: Schema.Types.Mixed, required: true },
        revisao: { type: Number, required: true },
        baseVersao: { type: Number, required: true },
        atualizadoEm: { type: Date, required: true },
        atualizadoPor: { type: String, required: true },
        historico: { type: [HistorySchema], default: [] },
    },
    { collection: "landing_drafts", versionKey: false, minimize: false },
)

interface CssDoc {
    hash: string
    css: string
    criadoEm: Date
}

const CssSchema = new Schema<CssDoc>({ hash: { type: String, required: true, unique: true }, css: { type: String, default: "" }, criadoEm: { type: Date, default: () => new Date() } }, { collection: "landing_css", versionKey: false })

const LockSchema = new Schema<StoredLandingLock>(
    {
        blocoId: { type: String, required: true, unique: true },
        dono: { type: String, required: true },
        clientId: { type: String, required: true },
        motivo: { type: String, required: true },
        sinalEm: { type: Date, required: true },
        interacaoEm: { type: Date, required: true },
        propostaId: { type: String, default: null },
    },
    { collection: "landing_locks", versionKey: false },
)

const FileSchema = new Schema<StoredLandingFile>(
    {
        id: { type: String, required: true, unique: true },
        finalidade: { type: String, required: true },
        nome: { type: String, required: true },
        tipo: { type: String, required: true },
        tamanho: { type: Number, required: true },
        chave: { type: String, required: true },
        enviadoPor: { type: String, required: true },
        enviadoEm: { type: Date, required: true },
        chavePdf: { type: String, default: null },
    },
    { collection: "landing_files", versionKey: false },
)

const ProposalSchema = new Schema<StoredLandingAiProposal>(
    {
        id: { type: String, required: true, unique: true },
        tipo: { type: String, required: true },
        status: { type: String, required: true },
        pedido: { type: String, required: true },
        por: { type: String, required: true },
        clientId: { type: String, required: true },
        mensagem: { type: String, default: null },
        aguardando: { type: Schema.Types.Mixed, default: [] },
        itens: { type: Schema.Types.Mixed, default: [] },
        avisos: { type: [String], default: [] },
        anexos: { type: [String], default: [] },
        aplicado: { type: Schema.Types.Mixed, default: [] },
        movimento: { type: Schema.Types.Mixed, default: null },
        movimentoAplicado: { type: Schema.Types.Mixed, default: [] },
        criadoEm: { type: Date, required: true },
        atualizadoEm: { type: Date, required: true },
    },
    { collection: "landing_ai_proposals", versionKey: false, minimize: false },
)

interface ConversationDoc {
    por: string
    mensagens: LandingAiConversationMessage[]
}
const ConversationSchema = new Schema<ConversationDoc>({ por: { type: String, required: true, unique: true }, mensagens: { type: Schema.Types.Mixed, default: [] } }, { collection: "landing_ai_conversations", versionKey: false, minimize: false })

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.LandingAiProposal
    delete mongoose.models.LandingAiConversation
    delete mongoose.models.LandingFile
    delete mongoose.models.LandingDraft
    delete mongoose.models.LandingCss
    delete mongoose.models.LandingLock
}

export const LandingDraftModel: Model<DraftDoc> = (mongoose.models.LandingDraft as Model<DraftDoc>) || mongoose.model<DraftDoc>("LandingDraft", DraftSchema)
export const LandingLockModel: Model<StoredLandingLock> = (mongoose.models.LandingLock as Model<StoredLandingLock>) || mongoose.model<StoredLandingLock>("LandingLock", LockSchema)
export const LandingFileModel: Model<StoredLandingFile> = (mongoose.models.LandingFile as Model<StoredLandingFile>) || mongoose.model<StoredLandingFile>("LandingFile", FileSchema)
export const LandingAiProposalModel: Model<StoredLandingAiProposal> = (mongoose.models.LandingAiProposal as Model<StoredLandingAiProposal>) || mongoose.model<StoredLandingAiProposal>("LandingAiProposal", ProposalSchema)
export const LandingAiConversationModel: Model<ConversationDoc> = (mongoose.models.LandingAiConversation as Model<ConversationDoc>) || mongoose.model<ConversationDoc>("LandingAiConversation", ConversationSchema)
export const LandingCssModel: Model<CssDoc> = (mongoose.models.LandingCss as Model<CssDoc>) || mongoose.model<CssDoc>("LandingCss", CssSchema)

const isDuplicateKey = (error: unknown) => (error as { code?: unknown } | null)?.code === 11000

const strip = (doc: DraftDoc | null): StoredLandingDraft | null => {
    if (!doc) return null
    const { _id: _ignored, ...rest } = doc
    return rest
}

export function mongooseLandingDraftStore(): LandingDraftStore {
    return {
        async get() {
            await dbConnect()
            return strip(await LandingDraftModel.findById(DRAFT_ID).lean<DraftDoc>())
        },
        async create(record) {
            await dbConnect()
            try {
                await LandingDraftModel.create({ ...record, _id: DRAFT_ID })
                return true
            } catch (error) {
                if (isDuplicateKey(error)) return false
                throw error
            }
        },
        async replace(expected, record) {
            await dbConnect()
            const result = await LandingDraftModel.replaceOne({ _id: DRAFT_ID, revisao: expected }, { ...record, _id: DRAFT_ID })
            return result.modifiedCount === 1
        },
    }
}

export function mongooseLandingCssStore(): LandingCssStore {
    return {
        async get(hash) {
            await dbConnect()
            return (await LandingCssModel.findOne({ hash }).lean<CssDoc>())?.css ?? null
        },
        async put(hash, css) {
            await dbConnect()
            try {
                await LandingCssModel.create({ hash, css })
            } catch (error) {
                if (!isDuplicateKey(error)) throw error
            }
        },
    }
}

/** Condição de trava vencida (a da IA não vence por falta de interação). */
const expiredFilter = (before: { sinal: Date; interacao: Date }) => ({ $or: [{ sinalEm: { $lt: before.sinal } }, { motivo: { $ne: "ia" as const }, interacaoEm: { $lt: before.interacao } }] })

export function mongooseLandingLockStore(): LandingLockStore {
    return {
        async list() {
            await dbConnect()
            return LandingLockModel.find().lean<StoredLandingLock[]>()
        },
        async acquire(lock, before) {
            await dbConnect()
            // Livre, da mesma sessão ou vencida: a trava é (re)gravada. Com outra sessão ativa, o índice único recusa.
            try {
                const result = await LandingLockModel.updateOne({ blocoId: lock.blocoId, $or: [{ clientId: lock.clientId }, ...expiredFilter(before).$or] }, { $set: lock }, { upsert: true })
                return result.upsertedCount === 1 || result.matchedCount === 1
            } catch (error) {
                if (isDuplicateKey(error)) return false
                throw error
            }
        },
        async heartbeat(clientId, now, interacao) {
            await dbConnect()
            await LandingLockModel.updateMany({ clientId }, { $set: interacao ? { sinalEm: now, interacaoEm: now } : { sinalEm: now } })
        },
        async heartbeatProposal(propostaId, now) {
            await dbConnect()
            await LandingLockModel.updateMany({ propostaId }, { $set: { sinalEm: now } })
        },
        async release(blocoId, clientId, includeAi) {
            await dbConnect()
            return (await LandingLockModel.deleteOne({ blocoId, clientId, ...(includeAi ? {} : { motivo: { $ne: "ia" as const } }) })).deletedCount === 1
        },
        async releaseExpired(before) {
            await dbConnect()
            const expired = await LandingLockModel.find(expiredFilter(before)).select({ blocoId: 1 }).lean<{ blocoId: string }[]>()
            if (!expired.length) return []
            await LandingLockModel.deleteMany({ blocoId: { $in: expired.map((lock) => lock.blocoId) }, ...expiredFilter(before) })
            return expired.map((lock) => lock.blocoId)
        },
    }
}

/** Registros dos arquivos em `landing_files`; o conteúdo fica no armazenamento do app (`put`/`get`, ex.: S3). */
export function mongooseLandingFileStore(content: Pick<LandingFileStore, "put" | "get" | "convertToPdf">): LandingFileStore {
    return {
        ...content,
        async save(record) {
            await dbConnect()
            await LandingFileModel.create(record)
        },
        async find(id) {
            await dbConnect()
            const found = await LandingFileModel.findOne({ id }).lean<StoredLandingFile & { _id?: unknown }>()
            if (!found) return null
            const { _id: _ignored, ...rest } = found
            return rest
        },
    }
}

/** Propostas que o editor mostra: em andamento, prontas, aplicadas (para desfazer) e com erro (até quem pediu fechar). */
export const LANDING_AI_OPEN_STATUSES: LandingAiProposalStatus[] = ["planejando", "aguardando", "gerando", "pronta", "aplicada", "erro"]
const CONVERSATION_MAX = 100

/** Propostas e conversas dos agentes (`landing_ai_proposals`, `landing_ai_conversations`). */
export function mongooseLandingAiStore(): LandingAiStore {
    const strip = <T>(doc: (T & { _id?: unknown }) | null): T | null => {
        if (!doc) return null
        const { _id: _ignored, ...rest } = doc
        return rest as T
    }
    return {
        async create(proposal) {
            await dbConnect()
            await LandingAiProposalModel.create(proposal)
        },
        async get(id) {
            await dbConnect()
            return strip(await LandingAiProposalModel.findOne({ id }).lean<StoredLandingAiProposal & { _id?: unknown }>())
        },
        async update(id, patch) {
            await dbConnect()
            await LandingAiProposalModel.updateOne({ id }, { $set: patch })
        },
        async listOpen() {
            await dbConnect()
            const since = new Date(Date.now() - 24 * 60 * 60_000)
            const docs = await LandingAiProposalModel.find({ status: { $in: LANDING_AI_OPEN_STATUSES }, atualizadoEm: { $gte: since } }).sort({ criadoEm: -1 }).limit(50).lean<(StoredLandingAiProposal & { _id?: unknown })[]>()
            return docs.map((doc) => strip(doc)!)
        },
        async getConversation(por) {
            await dbConnect()
            return (await LandingAiConversationModel.findOne({ por }).lean<ConversationDoc>())?.mensagens ?? []
        },
        async appendConversation(por, messages) {
            await dbConnect()
            await LandingAiConversationModel.updateOne({ por }, { $push: { mensagens: { $each: messages, $slice: -CONVERSATION_MAX } } }, { upsert: true })
        },
    }
}
