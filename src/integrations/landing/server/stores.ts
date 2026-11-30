// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema, type Model } from "mongoose"
import { dbConnect } from "../../../server/services"
import type { LandingCssStore } from "./css"
import type { LandingDraftStore, StoredLandingDraft } from "./editor"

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

const CssSchema = new Schema<CssDoc>({ hash: { type: String, required: true, unique: true }, css: { type: String, required: true }, criadoEm: { type: Date, default: () => new Date() } }, { collection: "landing_css", versionKey: false })

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.LandingDraft
    delete mongoose.models.LandingCss
}

export const LandingDraftModel: Model<DraftDoc> = (mongoose.models.LandingDraft as Model<DraftDoc>) || mongoose.model<DraftDoc>("LandingDraft", DraftSchema)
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
