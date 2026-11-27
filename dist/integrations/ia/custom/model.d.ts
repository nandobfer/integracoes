import { type Model } from "mongoose";
import type { AiCustomModel } from "./pure";
/** Cadastro dos provedores de IA customizados (`ai_custom_providers`); a configuração fica em `integration_configs`. */
export interface IAiCustomProvider {
    slug: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    createdBy: string;
    updatedBy: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const AiCustomProvider: Model<IAiCustomProvider>;
