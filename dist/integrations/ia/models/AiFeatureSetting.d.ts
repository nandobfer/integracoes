import { type Model } from "mongoose";
/**
 * Configuração de cada feature/agente do app que usa IA (`ai_feature_settings`, OPE-230): um documento por `feature`
 * com `settings` livre, validado pelo schema Zod do agente no app. Mesma coleção e formato de antes da biblioteca.
 */
export interface IAiFeatureSetting {
    feature: string;
    settings: Record<string, unknown>;
    updatedAt: Date;
    updatedBy: string;
}
export declare const AiFeatureSetting: Model<IAiFeatureSetting>;
