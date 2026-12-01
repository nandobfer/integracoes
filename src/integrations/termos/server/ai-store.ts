// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"
import { dbConnect } from "../../../server/services"
import { LEGAL_AI_OPEN_STATUSES } from "../ai-contract"
import type { LegalAiStore, LegalAiUpdateGuard, StoredLegalAiSession } from "./ai"

/**
 * Armazenamento padrão das conversas do Redator de termos em Mongoose (SOMENTE servidor): `legal_ai_sessions`, um
 * documento por conversa (`id` hex de 32), com as mensagens, a pergunta pendente e a proposta. As gravações do turno
 * usam guarda (status, turno e revisão) para nunca sobrescrever uma mudança feita no meio.
 */

const SessionSchema = new Schema(
    {
        id: { type: String, required: true, unique: true },
        dono: { type: String, required: true },
        canal: { type: String, required: true },
        status: { type: String, required: true },
        versaoBase: { type: Number, required: true },
        revisao: { type: Number, required: true },
        mensagens: { type: [Schema.Types.Mixed], default: [] },
        perguntaPendente: { type: Schema.Types.Mixed, default: null },
        proposta: { type: Schema.Types.Mixed, default: null },
        erro: { type: String, default: null },
        perguntasFeitas: { type: Number, default: 0 },
        versaoPublicada: { type: Number, default: null },
        turnoId: { type: String, default: null },
        rodandoDesde: { type: Date, default: null },
        instrucoesVersao: { type: Number, required: true },
        criadoEm: { type: Date, required: true },
        atualizadoEm: { type: Date, required: true },
    },
    { collection: "legal_ai_sessions", versionKey: false, minimize: false },
)
SessionSchema.index({ dono: 1, canal: 1, status: 1, atualizadoEm: -1 })
SessionSchema.index({ status: 1 })

const LegalAiSessionModel: Model<StoredLegalAiSession> = (mongoose.models.LegalAiSession as Model<StoredLegalAiSession>) || (mongoose.model("LegalAiSession", SessionSchema) as unknown as Model<StoredLegalAiSession>)

const strip = (doc: (StoredLegalAiSession & { _id?: unknown }) | null): StoredLegalAiSession | null => {
    if (!doc) return null
    const { _id: _ignored, ...rest } = doc
    return rest
}

/** Filtro da guarda (status, turno e revisão) para a gravação condicional. */
export function legalAiGuardFilter(guard: LegalAiUpdateGuard = {}): Record<string, unknown> {
    return {
        ...(guard.status ? { status: { $in: [...guard.status] } } : {}),
        ...(guard.turnoId !== undefined ? { turnoId: guard.turnoId } : {}),
        ...(guard.revisao !== undefined ? { revisao: guard.revisao } : {}),
    }
}

export function mongooseLegalAiStore(): LegalAiStore {
    return {
        async create(session) {
            await dbConnect()
            await LegalAiSessionModel.create(session)
        },
        async get(id) {
            await dbConnect()
            return strip(await LegalAiSessionModel.findOne({ id }).lean<StoredLegalAiSession & { _id?: unknown }>())
        },
        async findOpen(dono, canal) {
            await dbConnect()
            return strip(await LegalAiSessionModel.findOne({ dono, canal, status: { $in: [...LEGAL_AI_OPEN_STATUSES] } }).sort({ atualizadoEm: -1 }).lean<StoredLegalAiSession & { _id?: unknown }>())
        },
        async update(id, patch, guard) {
            await dbConnect()
            const { id: _id, ...rest } = patch
            const result = await LegalAiSessionModel.updateOne({ id, ...legalAiGuardFilter(guard) }, { $set: rest })
            return result.matchedCount === 1
        },
        async listRunning() {
            await dbConnect()
            const docs = await LegalAiSessionModel.find({ status: "pensando" }).limit(200).lean<(StoredLegalAiSession & { _id?: unknown })[]>()
            return docs.map((doc) => strip(doc)!)
        },
    }
}
