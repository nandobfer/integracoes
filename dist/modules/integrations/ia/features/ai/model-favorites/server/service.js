import { AiModelFavorite } from '../../../../../../../chunk-JSPN42OA.js';
import { AI_MODEL_FAVORITES_AUDIT_ENTITY, AI_MODEL_FAVORITES_UPDATED_EVENT } from '../../../../../../../chunk-EMXGAK6G.js';
import '../../../../../../../chunk-JUPN2MWD.js';
import { dbConnect, recordAudit, AcaoAuditoria, loggerFor, publishAppEvent } from '../../../../../../../chunk-2LBP6FIX.js';
import '../../../../../../../chunk-N7TAZHQI.js';
import '../../../../../../../chunk-2TOXMUPB.js';

// src/integrations/ia/features/ai/model-favorites/server/service.ts
var isDuplicateKey = (error) => typeof error === "object" && error !== null && error.code === 11e3;
async function listModelFavorites(userId) {
  await dbConnect();
  const docs = await AiModelFavorite.find({ userId }).sort({ createdAt: 1 }).lean();
  return { favorites: docs.map((doc) => ({ provider: doc.provider, model: doc.model })) };
}
async function changed(favorite, userId, action) {
  await recordAudit({
    userId,
    entidade: AI_MODEL_FAVORITES_AUDIT_ENTITY,
    entidadeId: `${favorite.provider}:${favorite.model}`,
    acao: action === "added" ? AcaoAuditoria.CRIAR : AcaoAuditoria.EXCLUIR,
    antes: action === "removed" ? { ...favorite } : void 0,
    depois: action === "added" ? { ...favorite } : void 0
  });
  loggerFor({ userId }).info({ ...favorite, action }, "Modelos favoritos atualizados");
  await publishAppEvent(AI_MODEL_FAVORITES_UPDATED_EVENT, { ...favorite, action });
}
async function addModelFavorite(favorite, userId) {
  await dbConnect();
  const filter = { userId, provider: favorite.provider, model: favorite.model };
  if (!await AiModelFavorite.findOne(filter).lean()) {
    try {
      await AiModelFavorite.create({ ...filter, createdAt: /* @__PURE__ */ new Date() });
      await changed(favorite, userId, "added");
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
    }
  }
  return listModelFavorites(userId);
}
async function removeModelFavorite(favorite, userId) {
  await dbConnect();
  const result = await AiModelFavorite.deleteOne({ userId, provider: favorite.provider, model: favorite.model });
  if (result.deletedCount > 0) await changed(favorite, userId, "removed");
  return listModelFavorites(userId);
}

export { addModelFavorite, listModelFavorites, removeModelFavorite };
