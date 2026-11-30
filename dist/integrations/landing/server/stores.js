// Importação padrão: o Mongoose é CJS e `models`/`model` não saem como export nomeado no ESM do Node.
import mongoose, { Schema } from "mongoose";
import { dbConnect } from "../../../server/services.js";
/**
 * Armazenamentos padrão do editor da Landing Page em Mongoose (SOMENTE servidor): o rascunho único
 * (`landing_drafts`, documento `_id: "rascunho"`) e o cache do CSS compilado (`landing_css`, por hash). O app pode
 * trocar qualquer um pelo próprio.
 */
const DRAFT_ID = "rascunho";
const HistorySchema = new Schema({ em: { type: Date, required: true }, por: { type: String, required: true }, acao: { type: String, required: true }, descricao: { type: String, required: true }, pedido: { type: String, default: null } }, { _id: false });
const DraftSchema = new Schema({
    _id: { type: String, required: true },
    documento: { type: Schema.Types.Mixed, required: true },
    revisao: { type: Number, required: true },
    baseVersao: { type: Number, required: true },
    atualizadoEm: { type: Date, required: true },
    atualizadoPor: { type: String, required: true },
    historico: { type: [HistorySchema], default: [] },
}, { collection: "landing_drafts", versionKey: false, minimize: false });
const CssSchema = new Schema({ hash: { type: String, required: true, unique: true }, css: { type: String, default: "" }, criadoEm: { type: Date, default: () => new Date() } }, { collection: "landing_css", versionKey: false });
const LockSchema = new Schema({
    blocoId: { type: String, required: true, unique: true },
    dono: { type: String, required: true },
    clientId: { type: String, required: true },
    motivo: { type: String, required: true },
    sinalEm: { type: Date, required: true },
    interacaoEm: { type: Date, required: true },
    propostaId: { type: String, default: null },
}, { collection: "landing_locks", versionKey: false });
const FileSchema = new Schema({
    id: { type: String, required: true, unique: true },
    finalidade: { type: String, required: true },
    nome: { type: String, required: true },
    tipo: { type: String, required: true },
    tamanho: { type: Number, required: true },
    chave: { type: String, required: true },
    enviadoPor: { type: String, required: true },
    enviadoEm: { type: Date, required: true },
    chavePdf: { type: String, default: null },
}, { collection: "landing_files", versionKey: false });
if (process.env.NODE_ENV === "development") {
    delete mongoose.models.LandingFile;
    delete mongoose.models.LandingDraft;
    delete mongoose.models.LandingCss;
    delete mongoose.models.LandingLock;
}
export const LandingDraftModel = mongoose.models.LandingDraft || mongoose.model("LandingDraft", DraftSchema);
export const LandingLockModel = mongoose.models.LandingLock || mongoose.model("LandingLock", LockSchema);
export const LandingFileModel = mongoose.models.LandingFile || mongoose.model("LandingFile", FileSchema);
export const LandingCssModel = mongoose.models.LandingCss || mongoose.model("LandingCss", CssSchema);
const isDuplicateKey = (error) => error?.code === 11000;
const strip = (doc) => {
    if (!doc)
        return null;
    const { _id: _ignored, ...rest } = doc;
    return rest;
};
export function mongooseLandingDraftStore() {
    return {
        async get() {
            await dbConnect();
            return strip(await LandingDraftModel.findById(DRAFT_ID).lean());
        },
        async create(record) {
            await dbConnect();
            try {
                await LandingDraftModel.create({ ...record, _id: DRAFT_ID });
                return true;
            }
            catch (error) {
                if (isDuplicateKey(error))
                    return false;
                throw error;
            }
        },
        async replace(expected, record) {
            await dbConnect();
            const result = await LandingDraftModel.replaceOne({ _id: DRAFT_ID, revisao: expected }, { ...record, _id: DRAFT_ID });
            return result.modifiedCount === 1;
        },
    };
}
export function mongooseLandingCssStore() {
    return {
        async get(hash) {
            await dbConnect();
            return (await LandingCssModel.findOne({ hash }).lean())?.css ?? null;
        },
        async put(hash, css) {
            await dbConnect();
            try {
                await LandingCssModel.create({ hash, css });
            }
            catch (error) {
                if (!isDuplicateKey(error))
                    throw error;
            }
        },
    };
}
/** Condição de trava vencida (a da IA não vence por falta de interação). */
const expiredFilter = (before) => ({ $or: [{ sinalEm: { $lt: before.sinal } }, { motivo: { $ne: "ia" }, interacaoEm: { $lt: before.interacao } }] });
export function mongooseLandingLockStore() {
    return {
        async list() {
            await dbConnect();
            return LandingLockModel.find().lean();
        },
        async acquire(lock, before) {
            await dbConnect();
            // Livre, da mesma sessão ou vencida: a trava é (re)gravada. Com outra sessão ativa, o índice único recusa.
            try {
                const result = await LandingLockModel.updateOne({ blocoId: lock.blocoId, $or: [{ clientId: lock.clientId }, ...expiredFilter(before).$or] }, { $set: lock }, { upsert: true });
                return result.upsertedCount === 1 || result.matchedCount === 1;
            }
            catch (error) {
                if (isDuplicateKey(error))
                    return false;
                throw error;
            }
        },
        async heartbeat(clientId, now, interacao) {
            await dbConnect();
            await LandingLockModel.updateMany({ clientId }, { $set: interacao ? { sinalEm: now, interacaoEm: now } : { sinalEm: now } });
        },
        async release(blocoId, clientId) {
            await dbConnect();
            return (await LandingLockModel.deleteOne({ blocoId, clientId })).deletedCount === 1;
        },
        async releaseExpired(before) {
            await dbConnect();
            const expired = await LandingLockModel.find(expiredFilter(before)).select({ blocoId: 1 }).lean();
            if (!expired.length)
                return [];
            await LandingLockModel.deleteMany({ blocoId: { $in: expired.map((lock) => lock.blocoId) }, ...expiredFilter(before) });
            return expired.map((lock) => lock.blocoId);
        },
    };
}
/** Registros dos arquivos em `landing_files`; o conteúdo fica no armazenamento do app (`put`/`get`, ex.: S3). */
export function mongooseLandingFileStore(content) {
    return {
        ...content,
        async save(record) {
            await dbConnect();
            await LandingFileModel.create(record);
        },
        async find(id) {
            await dbConnect();
            const found = await LandingFileModel.findOne({ id }).lean();
            if (!found)
                return null;
            const { _id: _ignored, ...rest } = found;
            return rest;
        },
    };
}
