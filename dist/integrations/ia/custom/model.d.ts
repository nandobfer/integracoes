import { type Model } from "mongoose";
import { type AiCustomEndUserId, type AiCustomModel } from "./pure";
/** Cadastro dos provedores de IA customizados (`ai_custom_providers`); a configuração fica em `integration_configs`. */
export interface IAiCustomProvider {
    slug: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    /** Parâmetros extras como texto JSON (não `Mixed`: chaves com `$` ou `.` não esbarram no Mongo); `null` = nenhum. */
    extraBodyJson?: string | null;
    endUserId?: AiCustomEndUserId;
    /** Id de reserva do usuário final (UUID gerado na primeira geração que precisa dele); nunca sai no DTO. */
    fallbackEndUserId?: string;
    createdBy: string;
    updatedBy: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const AiCustomProvider: Model<IAiCustomProvider>;
